import styles from './HistoryModal.module.css';

interface HistoryMessage {
  role: string;
  content: string;
}

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  historyData: HistoryMessage[];
  onClearHistory: () => void;
}

const HistoryModal = ({
  isOpen,
  onClose,
  historyData,
  onClearHistory
}: HistoryModalProps) => {
  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>对话历史记录</h3>
          <button onClick={onClose} className={styles.closeBtn}>✖️</button>
        </div>
        <div className={styles.modalBody}>
          {historyData.length === 0 ? (
            <div className={styles.noHistory}>暂时没有历史会话</div>
          ) : (
            <div className={styles.historyList}>
              {historyData.map((msg, index) => (
                <div key={index} className={`${styles.historyMsg} ${msg.role}`}>
                  <div className={styles.historyBubble}>
                    <span className={styles.roleLabel}>{msg.role === 'user' ? '🧑‍💻 我' : '🤖 模型'}</span>
                    <div className={styles.text}>{msg.content}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className={styles.modalFooter}>
          {historyData.length > 0 && (
            <button onClick={onClearHistory} className={`${styles.modalBtn} ${styles.dangerBtn}`}>
              清除历史
            </button>
          )}
          <button onClick={onClose} className={styles.modalBtn}>
            关闭
          </button>
        </div>
      </div>
    </div>
  );
};

export default HistoryModal;