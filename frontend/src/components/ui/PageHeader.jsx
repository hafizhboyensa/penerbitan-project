const PageHeader = ({ title, subtitle, action, className = "" }) => (
  <div className={`flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between ${className}`}>
    <div>
      <h1 className="text-2xl font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[32px] sm:leading-10">
        {title}
      </h1>
      {subtitle && <p className="mt-1.5 text-base leading-6 text-muted-light">{subtitle}</p>}
    </div>
    {action}
  </div>
);

export default PageHeader;
