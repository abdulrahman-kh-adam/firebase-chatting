import type { MessageData } from "./ChatWindow";
import { format } from "date-fns";

interface MessageBubbleProps {
  message: MessageData;
  isMine: boolean;
}

export const MessageBubble = ({ message, isMine }: MessageBubbleProps) => {
  const time = message.createdAt?.seconds 
    ? format(new Date(message.createdAt.seconds * 1000), 'p') 
    : '';

  return (
    <div className={`message-bubble-wrapper ${isMine ? 'mine' : 'theirs'}`}>
      <div className="message-bubble">
        {message.imageUrl && (
          <div className="message-image">
            <img src={message.imageUrl} alt="attached" loading="lazy" />
          </div>
        )}
        {message.text && <p className="message-text">{message.text}</p>}
        <span className="message-time">{time}</span>
      </div>
    </div>
  );
};
