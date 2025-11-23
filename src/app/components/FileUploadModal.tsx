import { useRef } from 'react';
import styles from './FileUploadModal.module.css';

interface FileUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedFile: File | null;
  setSelectedFile: (file: File | null) => void;
  uploading: boolean;
  uploadMessage: string;
  onUpload: () => void;
}

const FileUploadModal = ({
  isOpen,
  onClose,
  selectedFile,
  setSelectedFile,
  uploading,
  uploadMessage,
  onUpload
}: FileUploadModalProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setSelectedFile(e.target.files[0]);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files.length > 0) {
      if (fileInputRef.current) {
        fileInputRef.current.files = e.dataTransfer.files;
      }
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <h3>上传PDF文件</h3>
          <button onClick={onClose} className={styles.closeBtn}>✖️</button>
        </div>
        <div 
          className={styles.modalBody}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
        >
            <div className={styles.uploadContainer}>
              {/* 当没有选择文件时显示上传提示界面 */}
              {!selectedFile && (
                <>
                  <div className={styles.uploadIcon}>📄</div>
                  <p>拖拽PDF文件到此处，或</p>
                  <label className={`${styles.uploadBtn} ${styles.fileLabel}`}>
                    选择文件
                    <input 
                      type="file" 
                      name="file" 
                      ref={fileInputRef}
                      accept=".pdf" 
                      className={styles.fileInput}
                      onChange={handleFileChange}
                    />
                  </label>
                  <p className={styles.uploadHint}>支持的格式：PDF (最大10MB)</p>
                </>
              )}
              
              {/* 文件预览区域 - 当选择了文件时显示 */}
              {selectedFile && (
                <div className={styles.filePreview}>
                  <div className={styles.previewHeader}>
                    <span className={styles.previewIcon}>📄</span>
                    <div className={styles.previewInfo}>
                      <div className={styles.fileName}>{selectedFile.name}</div>
                      <div className={styles.fileSize}>{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</div>
                    </div>
                    <button 
                      type="button" 
                      className={styles.removeFileBtn}
                      onClick={() => {
                        setSelectedFile(null);
                        if (fileInputRef.current) {
                          fileInputRef.current.value = '';
                        }
                      }}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
              
              {uploadMessage && (
                <div className={`${styles.uploadMessage} ${uploadMessage.includes('失败') ? styles.errorMessage : ''}`}>
                  {uploadMessage}
                </div>
              )}
            </div>
            
            <div className={styles.modalFooter}>
            <button 
              type="button" 
              onClick={() => {
                onClose();
                setSelectedFile(null);
              }}
              className={styles.modalBtn}
              disabled={uploading}
            >
              取消
            </button>
            <button 
              type="button" 
              onClick={() => onUpload()}
              className={`${styles.modalBtn} ${styles.primaryBtn}`}
              disabled={uploading || !selectedFile}
            >
              {uploading ? '上传中...' : '上传'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FileUploadModal;