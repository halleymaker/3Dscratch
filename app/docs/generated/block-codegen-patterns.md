# 积木代码生成器模式扫描（自动生成）

> 源文件：`src/components/blocks/blockDefinitions.ts`
> 已注册 `forBlock` 数量：**149**

## 1. 调用模式计数

| 模式 | 出现次数 |
|------|----------|
| withTrace（语句块高亮） | 72 |
| playerAwait / playerSync / playerExpr | 37 |
| engineSync / engineAwait / engineExpr / loudnessExpr | 48 |
| 裸 __player.（未用 helper，应逐步清零） | 0 |
| 裸 __engine__.（未用 helper，应逐步清零） | 0 |

## 2. 分类约定（目标态）

| 类别 | 推荐 API | 说明 |
|------|-----------|------|
| 运动/外观 | `playerAwait` / `playerSync` / `playerExpr` | 对应 legacy `__player` |
| 侦测/变量/物理/3D | `engineExpr` / `engineSync` / `engineAwait` | 对应 `__engine__` |
| 语句块 | `withTrace` 包裹 | 注入 `beforeBlock` |

## 3. 积木类型列表（前 80 个）

- `motion_move_forward`
- `motion_move_backward`
- `motion_turn_left`
- `motion_turn_right`
- `motion_move_in_3d`
- `motion_jump`
- `motion_go_to_random`
- `motion_go_to_x_y`
- `motion_glide_to`
- `motion_point_in_direction`
- `motion_point_towards`
- `motion_change_x_by`
- `motion_change_y_by`
- `motion_set_x_to`
- `motion_set_y_to`
- `looks_say_for_seconds`
- `looks_say`
- `looks_think_for_seconds`
- `looks_think`
- `looks_show`
- `looks_hide`
- `looks_switch_costume`
- `looks_next_costume`
- `looks_change_size_by`
- `looks_set_size_to`
- `looks_change_color_effect`
- `looks_set_color_effect`
- `looks_clear_graphic_effects`
- `looks_go_to_front`
- `looks_go_back_layers`
- `looks_set_color`
- `looks_costume_number`
- `control_wait`
- `control_repeat`
- `control_forever`
- `control_if`
- `control_if_else`
- `control_wait_until`
- `control_repeat_until`
- `control_stop`
- `control_start_as_clone`
- `control_create_clone`
- `control_delete_clone`
- `control_broadcast`
- `control_broadcast_wait`
- `event_whenflagclicked`
- `event_whenkeypressed`
- `event_whenthisspriteclicked`
- `event_whenstageclicked`
- `event_whengreaterthan`
- `event_whenbackdropswitchesto`
- `event_whenbroadcastreceived`
- `event_whentimer`
- `event_when_distance`
- `event_when_collision`
- `event_when_proximity`
- `event_when_sceneloaded`
- `event_when_start`
- `event_when_stop`
- `operator_add`
- `operator_subtract`
- `operator_multiply`
- `operator_divide`
- `operator_random`
- `operator_gt`
- `operator_lt`
- `operator_equals`
- `operator_and`
- `operator_or`
- `operator_not`
- `sensing_sprite_name`
- `sensing_last_clicked_sprite_name`
- `sensing_last_stage_click_time`
- `sensing_askandwait`
- `sensing_answer`
- `sensing_keypressed`
- `sensing_mousedown`
- `sensing_mousex`
- `sensing_mousey`
- `sensing_timer`

… 共 149 个，详见源文件。


运行 `npm run analyze:block-codegen` 可刷新本报告。
