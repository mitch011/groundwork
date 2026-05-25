import Modal from './Modal.jsx'

export default function ConfirmModal({ open, onClose, onConfirm, title, message }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`⚠️ ${title ?? 'Confirm'}`}
      size="sm"
      footer={
        <>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-danger" onClick={() => { onConfirm?.(); onClose?.() }}>Confirm</button>
        </>
      }
    >
      <p style={{ color: 'var(--t1)', lineHeight: 1.6 }}>{message}</p>
    </Modal>
  )
}
