
import { useState, useRef, useEffect } from "react";
import { api } from "../services/api";
import {
  Sparkles,
  Send,
  RotateCcw,
  Bot,
  User,
  LoaderCircle,
  MessageCircle
} from "lucide-react";

const suggestions = [
  "Who is the top scorer?",
  "Compare the best batters",
  "Which bowler performed best?",
  "Explain the current match situation"
];

export default function AskMatch() {
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);

  const bottomRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "end"
    });
  }, [messages, busy]);

  async function ask(e, suggestedQuestion) {
    e?.preventDefault();

    const currentQuestion = (
      suggestedQuestion ?? question
    ).trim();

    if (!currentQuestion || busy) return;

    const history = messages
      .filter(message =>
        message.role === "user" ||
        message.role === "assistant"
      )
      .slice(-8)
      .map(message => ({
        role: message.role,
        content: message.content
      }));

    const userMessage = {
      role: "user",
      content: currentQuestion
    };

    setMessages(previous => [
      ...previous,
      userMessage
    ]);

    setQuestion("");
    setBusy(true);

    try {
      const response = await api("/matches/demo/ask", {
        method: "POST",
        body: JSON.stringify({
          question: currentQuestion,
          history
        })
      });

      setMessages(previous => [
        ...previous,
        {
          role: "assistant",
          content: response.answer ||
            "I couldn't generate an answer. Please try again."
        }
      ]);
    } catch (error) {
      setMessages(previous => [
        ...previous,
        {
          role: "assistant",
          content: error.message ||
            "Something went wrong. Please try again."
        }
      ]);
    } finally {
      setBusy(false);
      inputRef.current?.focus();
    }
  }

  function clearConversation() {
    if (busy) return;

    setMessages([]);
    setQuestion("");
    inputRef.current?.focus();
  }

  return (
    <main className="page narrow">
      <section className="panel ask-panel">
        <div className="ask-header">
          <div>
            <span className="eyebrow">
              <Sparkles size={14} />
              GEMINI MATCH INTELLIGENCE
            </span>

            <h1>Ask the Match</h1>

            <p className="muted">
              Your conversational cricket analyst.
              Ask anything about the match and explore
              follow-up questions.
            </p>
          </div>

          <button
            type="button"
            className="secondary ask-clear"
            onClick={clearConversation}
            disabled={busy || messages.length === 0}
          >
            <RotateCcw size={15} />
            Clear
          </button>
        </div>

        <div className="ask-chat">
          {messages.length === 0 ? (
            <div className="ask-welcome">
              <div className="ask-welcome-icon">
                <Bot size={30} />
              </div>

              <h2>Let's talk cricket.</h2>

              <p className="muted">
                Ask your first question. Then keep the
                conversation going with follow-ups.
              </p>

              <div className="ask-suggestions">
                {suggestions.map(item => (
                  <button
                    key={item}
                    type="button"
                    className="ask-suggestion"
                    disabled={busy}
                    onClick={() => ask(null, item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="ask-messages">
              {messages.map((message, index) => (
                <div
                  key={index}
                  className={`ask-message ${
                    message.role === "user"
                      ? "ask-user"
                      : "ask-assistant"
                  }`}
                >
                  <div className="ask-avatar">
                    {message.role === "user"
                      ? <User size={17} />
                      : <Sparkles size={17} />
                    }
                  </div>

                  <div className="ask-bubble">
                    <span className="ask-sender">
                      {message.role === "user"
                        ? "YOU"
                        : "KRIKBUZZ AI"
                      }
                    </span>

                    <p>{message.content}</p>
                  </div>
                </div>
              ))}

              {busy && (
                <div className="ask-message ask-assistant">
                  <div className="ask-avatar">
                    <Sparkles size={17} />
                  </div>

                  <div className="ask-bubble ask-thinking">
                    <LoaderCircle
                      size={17}
                      className="ask-spinner"
                    />
                    Analysing the match...
                  </div>
                </div>
              )}

              <div ref={bottomRef} />
            </div>
          )}
        </div>

        <form
          className="ask-composer"
          onSubmit={ask}
        >
          <textarea
            ref={inputRef}
            rows="2"
            maxLength={500}
            value={question}
            placeholder="Ask a cricket question or follow up..."
            onChange={e => setQuestion(e.target.value)}
            onKeyDown={e => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                ask(e);
              }
            }}
            disabled={busy}
          />

          <div className="ask-composer-footer">
            <span className="muted">
              <MessageCircle size={13} />
              {question.length}/500
              {" · "}
              Shift + Enter for a new line
            </span>

            <button
              className="primary ask-send"
              type="submit"
              disabled={busy || !question.trim()}
            >
              {busy ? (
                <LoaderCircle
                  size={17}
                  className="ask-spinner"
                />
              ) : (
                <Send size={17} />
              )}

              {busy ? "Thinking..." : "Send"}
            </button>
          </div>
        </form>

        <p className="ask-disclaimer muted">
          Match-specific answers use stored match data.
          Missing statistics are never invented.
        </p>
      </section>
    </main>
  );
}
