import * as CANNON from "cannon-es";

export interface RaycastHit {
  hit: boolean;
  hitPoint?: { x: number; y: number; z: number };
  bodyId?: number;
}

export interface PhysicsObjectDescriptor {
  objectKey: string;
  getPosition: () => { x: number; y: number; z: number };
  getHalfExtents?: () => { x: number; y: number; z: number };
  getRadius?: () => number;
  type?: "static" | "dynamic";
  mass?: number;
  trigger?: boolean;
  friction?: number;
  bounciness?: number;
}

export interface CollisionEvent {
  a: string;
  b: string;
}

/** 单帧物理积分结束后的位姿快照（用于引擎批量写回 Store） */
export interface PhysicsStepResult {
  player: { x: number; y: number; z: number };
  /** 非玩家的 dynamic body（objectKey 与项目精灵 id 对齐） */
  dynamicSprites: Array<{ objectKey: string; x: number; y: number; z: number }>;
}

/**
 * Phase3：Cannon-es 物理管理器（最小可用）
 * Phase4/里程碑2：升级为多 body + 碰撞事件回调（最小可用）
 * - 以 objectKey（推荐 id）作为刚体主键
 * - 默认：player 为 dynamic，其它注册对象为 static box（若提供 halfExtents/radius）
 * - 碰撞：通过回调抛出 a/b objectKey（去重：按 step）
 */
export class PhysicsManager {
  private enabled = false;
  private world: CANNON.World | null = null;

  private descriptors = new Map<string, PhysicsObjectDescriptor>();
  private bodies = new Map<string, CANNON.Body>(); // objectKey -> body
  private bodyIdToKey = new Map<number, string>();

  private playerKey: string = "player";
  private getPlayerPos: (() => { x: number; y: number; z: number }) | null = null;
  private onCollision: ((evt: CollisionEvent) => void) | null = null;
  private stepId = 0;
  private firedThisStep = new Set<string>();

  private gravity = 9.82;
  private friction = 0.3;
  private bounciness = 0.0;
  private groundMaterial: CANNON.Material | null = null;
  private playerMaterial: CANNON.Material | null = null;
  private mass = 1.0;
  private rigidbody = true;
  private trigger = false;

  enable(
    enabled: boolean,
    options: {
      playerKey?: string;
      getPlayerPos: () => { x: number; y: number; z: number };
      setPlayerPos?: (p: { x: number; y: number; z: number }) => void;
      onCollision?: (evt: CollisionEvent) => void;
    }
  ) {
    this.enabled = enabled;
    if (!enabled) {
      this.world = null;
      this.bodies.clear();
      this.bodyIdToKey.clear();
      this.getPlayerPos = null;
      this.onCollision = null;
      this.firedThisStep.clear();
      return;
    }
    this.playerKey = options.playerKey ?? "player";
    this.getPlayerPos = options.getPlayerPos;
    this.onCollision = options.onCollision ?? null;
    const w = new CANNON.World();
    w.gravity.set(0, -this.gravity, 0);
    w.broadphase = new CANNON.SAPBroadphase(w);
    w.allowSleep = true;

    // 地面
    const groundMat = new CANNON.Material("ground");
    this.groundMaterial = groundMat;
    const groundBody = new CANNON.Body({ mass: 0, material: groundMat });
    groundBody.addShape(new CANNON.Plane());
    groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
    w.addBody(groundBody);

    // 玩家
    const p = options.getPlayerPos();
    const mat = new CANNON.Material("player");
    this.playerMaterial = mat;
    const body = new CANNON.Body({
      mass: this.rigidbody ? this.mass : 0,
      material: mat,
      position: new CANNON.Vec3(p.x, p.y, p.z),
    });
    body.addShape(new CANNON.Box(new CANNON.Vec3(0.5, 0.5, 0.5)));
    body.linearDamping = 0.01;
    body.angularDamping = 0.9;
    body.collisionResponse = !this.trigger;
    w.addBody(body);

    // 接触材质
    const cm = new CANNON.ContactMaterial(groundMat, mat, {
      friction: this.friction,
      restitution: this.bounciness,
    });
    w.defaultContactMaterial.friction = this.friction;
    w.addContactMaterial(cm);

    // 注册 player body
    this.world = w;
    this.attachBody(this.playerKey, body);
    void mat;

    // 初始化已注册的静态对象
    for (const d of this.descriptors.values()) {
      if (d.objectKey === this.playerKey) continue;
      this.ensureBodyForDescriptor(d);
    }
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  setGravity(g: number) {
    if (!Number.isFinite(g)) return;
    this.gravity = Math.max(0, g);
    if (this.world) this.world.gravity.set(0, -this.gravity, 0);
  }

  setFriction(v: number) {
    if (!Number.isFinite(v)) return;
    this.friction = Math.min(1, Math.max(0, v));
    if (this.world) this.world.defaultContactMaterial.friction = this.friction;
  }

  setBounciness(v: number) {
    if (!Number.isFinite(v)) return;
    this.bounciness = Math.min(1, Math.max(0, v));
    // restitution 主要在 ContactMaterial 上；最小实现不重建 CM
  }

  setMass(m: number) {
    if (!Number.isFinite(m)) return;
    this.mass = Math.max(0, m);
    const pb = this.bodies.get(this.playerKey);
    if (pb && this.rigidbody) {
      pb.mass = this.mass;
      pb.updateMassProperties();
    }
  }

  setRigidbody(isRigid: boolean) {
    this.rigidbody = Boolean(isRigid);
    const pb = this.bodies.get(this.playerKey);
    if (pb) {
      pb.mass = this.rigidbody ? this.mass : 0;
      pb.type = this.rigidbody ? CANNON.Body.DYNAMIC : CANNON.Body.STATIC;
      pb.updateMassProperties();
    }
  }

  setTrigger(isTrigger: boolean) {
    this.trigger = Boolean(isTrigger);
    const pb = this.bodies.get(this.playerKey);
    if (pb) {
      pb.collisionResponse = !this.trigger;
    }
  }

  applyForce(force: { x: number; y: number; z: number }) {
    const pb = this.bodies.get(this.playerKey);
    if (!pb) return;
    const f = new CANNON.Vec3(force.x, force.y, force.z);
    pb.applyForce(f, pb.position);
  }

  registerObject(desc: PhysicsObjectDescriptor) {
    const key = String(desc.objectKey ?? "").trim();
    if (!key) return;
    this.descriptors.set(key, { ...desc, objectKey: key });
    if (this.enabled) this.ensureBodyForDescriptor({ ...desc, objectKey: key });
  }

  unregisterObject(objectKey: string) {
    const key = String(objectKey ?? "").trim();
    if (!key) return;
    this.descriptors.delete(key);
    const body = this.bodies.get(key);
    if (body && this.world) {
      this.world.removeBody(body);
    }
    if (body) {
      this.bodies.delete(key);
      this.bodyIdToKey.delete(body.id);
    }
  }

  /**
   * Store 权威位姿已变（如脚本 setObjectPosition）：在下一帧 step 前把玩家刚体拉回与 Store 一致。
   */
  syncPlayerBodyFromStore(): void {
    if (!this.enabled || !this.world) return;
    const pb = this.bodies.get(this.playerKey);
    const gp = this.getPlayerPos?.();
    if (!pb || !gp) return;
    pb.position.set(gp.x, gp.y, gp.z);
    pb.velocity.set(0, 0, 0);
    pb.angularVelocity.set(0, 0, 0);
  }

  /**
   * 脚本/UI 已改 Store 位姿：将对应刚体拉回（teleport），避免与下一帧积分振荡。
   * 用于 dynamic 项目精灵；玩家仍用 syncPlayerBodyFromStore。
   */
  syncBodyFromStoreKey(objectKey: string): void {
    if (!this.enabled || !this.world) return;
    const key = String(objectKey ?? "").trim();
    if (!key || key === this.playerKey) return;
    const body = this.bodies.get(key);
    const d = this.descriptors.get(key);
    const p = d?.getPosition?.();
    if (!body || !p) return;
    body.position.set(p.x, p.y, p.z);
    body.velocity.set(0, 0, 0);
    body.angularVelocity.set(0, 0, 0);
  }

  step(deltaSeconds: number, onStep?: (result: PhysicsStepResult) => void) {
    if (!this.enabled || !this.world) return;
    const pb = this.bodies.get(this.playerKey);
    if (!pb) return;

    this.stepId++;
    this.firedThisStep.clear();

    // 仅同步静态体：dynamic 由积分推进（脚本 teleport 用 syncBodyFromStoreKey）
    for (const [key, body] of this.bodies.entries()) {
      if (key === this.playerKey) continue;
      const d = this.descriptors.get(key);
      if (!d) continue;
      if (d.type === "dynamic") continue;
      const p = d.getPosition?.();
      if (!p) continue;
      body.position.set(p.x, p.y, p.z);
      body.velocity.set(0, 0, 0);
      body.angularVelocity.set(0, 0, 0);
    }

    const dt = Math.max(0, Math.min(0.1, deltaSeconds));
    this.world.step(1 / 60, dt, 3);

    const dynamicSprites: PhysicsStepResult["dynamicSprites"] = [];
    for (const [key, body] of this.bodies.entries()) {
      if (key === this.playerKey) continue;
      const d = this.descriptors.get(key);
      if (d?.type !== "dynamic") continue;
      dynamicSprites.push({
        objectKey: key,
        x: body.position.x,
        y: body.position.y,
        z: body.position.z,
      });
    }

    const result: PhysicsStepResult = {
      player: { x: pb.position.x, y: pb.position.y, z: pb.position.z },
      dynamicSprites,
    };
    onStep?.(result);
  }

  raycast(start: { x: number; y: number; z: number }, end: { x: number; y: number; z: number }): RaycastHit {
    if (!this.enabled || !this.world) return { hit: false };
    const from = new CANNON.Vec3(start.x, start.y, start.z);
    const to = new CANNON.Vec3(end.x, end.y, end.z);
    const result = new CANNON.RaycastResult();
    const hit = this.world.raycastClosest(from, to, {}, result);
    if (!hit) return { hit: false };
    return {
      hit: true,
      hitPoint: { x: result.hitPointWorld.x, y: result.hitPointWorld.y, z: result.hitPointWorld.z },
      bodyId: result.body?.id,
    };
  }

  private attachBody(objectKey: string, body: CANNON.Body) {
    this.bodies.set(objectKey, body);
    this.bodyIdToKey.set(body.id, objectKey);

    body.addEventListener("collide", (e: { body: CANNON.Body }) => {
      const otherKey = this.bodyIdToKey.get(e.body?.id ?? -1);
      if (!otherKey || otherKey === objectKey) return;
      const pairKey = [objectKey, otherKey].sort().join("|");
      if (this.firedThisStep.has(pairKey)) return;
      this.firedThisStep.add(pairKey);
      this.onCollision?.({ a: objectKey, b: otherKey });
    });
  }

  private ensureBodyForDescriptor(desc: PhysicsObjectDescriptor) {
    if (!this.world) return;
    const key = desc.objectKey;
    if (!key) return;
    if (key === this.playerKey) return;
    if (this.bodies.has(key)) return;

    const p = desc.getPosition?.();
    if (!p) return;

    // shape：优先 box（halfExtents），其次 sphere（radius）
    const he = desc.getHalfExtents?.();
    const r = desc.getRadius?.();
    const shape =
      he
        ? new CANNON.Box(new CANNON.Vec3(Math.max(0.01, he.x), Math.max(0.01, he.y), Math.max(0.01, he.z)))
        : Number.isFinite(r) && (r ?? 0) > 0
          ? new CANNON.Sphere(Math.max(0.01, r as number))
          : null;
    if (!shape) return;

    const type = desc.type ?? "static";
    const mass = type === "dynamic" ? Math.max(0, desc.mass ?? 1) : 0;
    const trigger = Boolean(desc.trigger);
    const bodyMat = new CANNON.Material(`obj:${key}`);

    const body = new CANNON.Body({
      mass,
      position: new CANNON.Vec3(p.x, p.y, p.z),
      type: mass > 0 ? CANNON.Body.DYNAMIC : CANNON.Body.STATIC,
      material: bodyMat,
    });
    body.addShape(shape);
    body.collisionResponse = !trigger;

    this.world.addBody(body);
    this.attachBody(key, body);

    // per-object contact material (ground & player)
    const friction = Number.isFinite(desc.friction as number) ? Math.min(1, Math.max(0, desc.friction as number)) : this.friction;
    const restitution = Number.isFinite(desc.bounciness as number) ? Math.min(1, Math.max(0, desc.bounciness as number)) : this.bounciness;
    if (this.groundMaterial) {
      this.world.addContactMaterial(new CANNON.ContactMaterial(this.groundMaterial, bodyMat, { friction, restitution }));
    }
    if (this.playerMaterial) {
      this.world.addContactMaterial(new CANNON.ContactMaterial(this.playerMaterial, bodyMat, { friction, restitution }));
    }
  }
}

