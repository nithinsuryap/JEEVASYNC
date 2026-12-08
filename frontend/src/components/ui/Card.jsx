export default function Card({ as: Tag = "div", className = "", children, ...props }) {
  return (
    <Tag className={`rounded-2xl bg-surface p-5 shadow-card ring-1 ring-line ${className}`} {...props}>
      {children}
    </Tag>
  );
}
