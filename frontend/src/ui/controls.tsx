import {
  Component,
  useLayoutEffect,
  useId,
  useRef,
  type ReactNode,
  type ComponentProps,
} from 'react';
import { X } from 'lucide-react';

export function Button({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button type="button" className={'iq-button ' + className} {...props} />
  );
}
export function IconButton({
  label,
  ...props
}: ComponentProps<'button'> & { label: string }) {
  return <Button aria-label={label} title={label} {...props} />;
}
export function Dialog({
  title,
  close,
  children,
  variant = '',
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  variant?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const node = ref.current!;
    node.showModal();
    node.querySelector<HTMLInputElement>('input')?.focus();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={'iq-dialog ' + variant}
      aria-labelledby={id}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div>
        <header>
          <h2 id={id}>{title}</h2>
          <IconButton label="Close" onClick={close}>
            <X />
          </IconButton>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function Loading() {
  return (
    <div className="iq-state" role="status">
      Loading workspace…
      <div className="iq-skeleton" />
    </div>
  );
}
export class ModuleBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <section className="iq-state" role="alert">
        This module could not load. Check your connection or browser graphics
        support. <Button onClick={() => location.reload()}>Reload</Button>
      </section>
    ) : (
      this.props.children
    );
  }
}
