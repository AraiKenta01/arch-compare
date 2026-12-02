export function ErrorMessages({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null

  return (
    <ul className="error-messages">
      {messages.map((message) => (
        <li key={message}>{message}</li>
      ))}
    </ul>
  )
}
