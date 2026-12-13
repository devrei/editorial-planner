// Tool screens open with the screen's name and one line of help, not a marketing headline.
export function ToolHeader({ title, copy }: { title: string; copy: string }) {
  return (
    <header className="tool-header">
      <h1>{title}</h1>
      <p>{copy}</p>
    </header>
  )
}
