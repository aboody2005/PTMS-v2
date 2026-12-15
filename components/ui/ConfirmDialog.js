'use client';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import Modal from './Modal';

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  tone = 'danger',
  loading = false,
}) {
  const Icon = tone === 'danger' ? AlertTriangle : CheckCircle2;

  return (
    <Modal
      open={open}
      onClose={loading ? undefined : onClose}
      title={title}
      icon={Icon}
      iconTone={tone === 'danger' ? 'rose' : 'indigo'}
      size="sm"
      zIndex={1300}
      closeOnBackdrop={!loading}
      footer={
        <>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onClose}
            disabled={loading}
          >
            {cancelText}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${tone === 'danger' ? 'bg-rose-600 hover:bg-rose-700 text-white' : 'btn-primary'}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
            {confirmText}
          </button>
        </>
      }
    >
      <div className="text-sm text-[var(--text-secondary)] leading-relaxed">{message}</div>
    </Modal>
  );
}
