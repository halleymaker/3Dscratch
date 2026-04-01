import { useCallback, useEffect, useRef, useState } from 'react';
import { useStore } from '@/store/useStore';
import { executionEngineV2 } from '@/core/runtime/executionEngineV2';
import { Button } from '@/components/ui/button';

export function RuntimeAskOverlay() {
  const runtimeAsk = useStore((s) => s.runtimeAsk);
  const [value, setValue] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (runtimeAsk) {
      setValue('');
      queueMicrotask(() => inputRef.current?.focus());
    }
  }, [runtimeAsk]);

  const submit = useCallback(() => {
    executionEngineV2.finishRuntimeAsk(value);
  }, [value]);

  const cancel = useCallback(() => {
    executionEngineV2.finishRuntimeAsk('');
  }, []);

  if (!runtimeAsk) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="runtime-ask-title"
    >
      <div className="w-full max-w-md rounded-lg border border-slate-600 bg-slate-800 p-4 shadow-xl">
        <p id="runtime-ask-title" className="mb-3 text-sm text-slate-200">
          {runtimeAsk.question}
        </p>
        <input
          ref={inputRef}
          id="runtime-ask-input"
          name="runtimeAskAnswer"
          className="mb-4 w-full rounded border border-slate-600 bg-slate-900 px-3 py-2 text-slate-100 outline-none focus:border-sky-500"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              submit();
            }
          }}
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={cancel}>
            取消
          </Button>
          <Button type="button" size="sm" onClick={submit}>
            确定
          </Button>
        </div>
      </div>
    </div>
  );
}
