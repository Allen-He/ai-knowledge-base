'use client';
import { useState, useRef, useEffect } from 'react';
import styles from './page.module.css';
import FileUploadModal from './components/FileUploadModal';
import HistoryModal from './components/HistoryModal';

// 打字机效果组件
const Typewriter = ({ text, speed = 20, isStreaming = true }: { text: string; speed?: number; isStreaming?: boolean }) => {
  const [displayedText, setDisplayedText] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // 当文本变化时重置打字效果
  useEffect(() => {
    if (text === '') {
      setDisplayedText('');
      setCurrentIndex(0);
      return;
    }
    
    // 如果不是流式传输（即响应已完成），直接显示完整文本
    if (!isStreaming) {
      setDisplayedText(text);
      setCurrentIndex(text.length);
      return;
    }
    
    // 停止之前的定时器
    let timer: NodeJS.Timeout;
    
    // 开始逐字显示
    const typeNextChar = () => {
      if (currentIndex < text.length) {
        timer = setTimeout(() => {
          setDisplayedText(text.substring(0, currentIndex + 1));
          setCurrentIndex(currentIndex + 1);
          typeNextChar();
        }, speed);
      }
    };
    
    typeNextChar();
    
    // 清理定时器
    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [text, currentIndex, speed, isStreaming]);
  
  return <>{displayedText}</>;
};

export default function Home() {
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<{role: 'user' | 'bot'; text: string}[]>([]);
  const [loading, setLoading] = useState(false);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyData, setHistoryData] = useState<{role: string; content: string}[]>([]);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const chatBoxRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (chatBoxRef.current) {
      chatBoxRef.current.scrollTo({
        top: chatBoxRef.current.scrollHeight,
        behavior: 'smooth'
      });
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const question = input.trim();
    if (!question) return;

    // 添加用户消息
    setMessages(prev => [...prev, { role: 'user', text: question }]);
    setInput('');
    setLoading(true);

    try {
      // 发送请求到API
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { 'Content-Type': "application/json" },
        body: JSON.stringify({ question })
      });

      if (!res.ok) {
        throw new Error('请求失败');
      }

      const reader = res.body?.getReader();
      if (!reader) {
        throw new Error("响应流为空");
      }

      const decoder = new TextDecoder("utf-8");
      let botMessage = "";

      // 添加一个空的机器人消息占位符
      setMessages(prev => [...prev, { role: 'bot', text: '' }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split("\n").filter(line => line.trim());

        for (const line of lines) {
          try {
            const data = JSON.parse(line);
            if (data.response) {
              setLoading(false);
              botMessage += data.response;
              // 更新机器人消息
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1] = { ...updated[updated.length - 1], text: botMessage };
                return updated;
              });
            }
          } catch (e) {
            console.error("JSON解析失败：", e);
          }
        }
      }
    } catch (error) {
      console.error('发送消息失败:', error);
      setMessages(prev => [...prev, { role: 'bot', text: '抱歉，发送消息失败，请稍后再试。' }]);
    } finally {
      setLoading(false);
    }
  };

  const showHistory = async () => {
    try {
      const response = await fetch('/api/history');
      
      if (response.ok) {
        const data = await response.json();
        setHistoryData(data.conversations);
        setShowHistoryModal(true);
      } else {
        alert("获取历史记录失败☹️");
      }
    } catch (error) {
      alert("获取历史记录失败，请检查网络");
    }
  };

  const closeHistory = () => {
    setShowHistoryModal(false);
  };

  const clearHistory = async () => {
    if (!confirm("确定是否要清除所有的会话历史记录？该操作不可逆")) return;

    try {
      const response = await fetch("/api/clear", {
        method: "POST",
        headers: { 'Content-Type': 'application/json' }
      });
      if (response.ok) {
        setMessages([]);
        alert("对话历史已删除");
      } else {
        alert("清除失败，请稍候再试");
      }
    } catch (error) {
      alert("清除失败，请检查网络");
    }
  };

  const handleFileUpload = async () => {
    const file = selectedFile;
    console.log('上传的文件:', file);
    
    if (!file) {
      setUploadMessage('请选择一个PDF文件');
      return;
    }
    
    setUploading(true);
    setUploadMessage('正在上传文件...');

    const formData = new FormData();
    formData.append('file', file);
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      
      if (response.ok) {
        setUploadMessage('文件上传成功！');
        setTimeout(() => {
          setShowUploadModal(false);
          setUploadMessage('');
          setSelectedFile(null); // 重置选中文件状态
        }, 0);
      } else {
        setUploadMessage(data.error || '上传失败');
      }
    } catch (error) {
      setUploadMessage('上传失败，请检查网络');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={styles.chatContainer}>
      <div className={styles.chatHeader}>
        <h1>AI知识库</h1>
        <div className={styles.headerButtons}>
          <button onClick={() => setShowUploadModal(true)} className={`${styles.headerBtn} ${styles.uploadBtn}`} title="上传文件">上传PDF</button>
          <button onClick={showHistory} className={`${styles.headerBtn} ${styles.historyBtn}`} title="查看历史">查看历史</button>
          <button onClick={clearHistory} className={`${styles.headerBtn} ${styles.historyBtn}`} title="清除历史">删除会话历史</button>
        </div>
      </div>

      {/* 消息列表 */}
      <div className={styles.chatBox} ref={chatBoxRef}>
        {messages.map((msg, index) => (
          <div key={index} className={`${styles.chatMsg} ${msg.role}`}>
            <div className={styles.bubble}>
              <span className={styles.roleLabel}>{msg.role === 'user' ? '我⌨️' : '机器人🤖'}</span>
              <div className={styles.text}>
                {msg.role === 'user' ? (
                  msg.text
                ) : (
                  // 对机器人消息应用打字机效果
                  <Typewriter 
                    text={msg.text} 
                    isStreaming={index === messages.length - 1} // 只对最新的机器人消息使用流式效果
                  />
                )}
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div className={`${styles.chatMsg} bot`}>
            <div className={styles.bubble}>
              <span className={styles.roleLabel}>机器人🤖</span>
              <div className={styles.text}>
                正在思考<span className={styles.dot}>.</span><span className={styles.dot}>..</span>
              </div>
            </div>
          </div>
        )}
      </div>

      <form className={styles.inputArea} onSubmit={handleSubmit}>
        <input 
          type="text" 
          value={input} 
          onChange={(e) => setInput(e.target.value)}
          placeholder="请输入您的问题..." 
        />
        <button type="submit" disabled={loading}>
          {loading ? (
            <>
              发送中
              <span className={styles.dot}> </span>
              <span className={styles.dot}>..</span>
            </>
          ) : (
            '发送'
          )}
        </button>
      </form>

      {/* 使用抽离的组件 */}
      <HistoryModal 
        isOpen={showHistoryModal}
        onClose={closeHistory}
        historyData={historyData}
        onClearHistory={clearHistory}
      />
      
      <FileUploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        selectedFile={selectedFile}
        setSelectedFile={setSelectedFile}
        uploading={uploading}
        uploadMessage={uploadMessage}
        onUpload={handleFileUpload}
      />
    </div>
  );
}
