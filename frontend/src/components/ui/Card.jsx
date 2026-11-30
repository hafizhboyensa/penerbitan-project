const Card = ({ children, className = "", as: Tag = "div", ...props }) => (
  <Tag className={`card ${className}`} {...props}>
    {children}
  </Tag>
);

export const CardHeader = ({ title, subtitle, action, className = "" }) => (
  <div className={`card-header ${className}`}>
    <div>
      <h3 className="card-title">{title}</h3>
      {subtitle && <p className="card-subtitle">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export const CardBody = ({ children, className = "" }) => (
  <div className={`px-6 py-5 ${className}`}>{children}</div>
);

export default Card;
