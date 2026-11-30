import { IconSearch } from "../icons";

const SearchBox = ({ placeholder = "Cari kode pesanan, judul, atau penulis…" }) => (
  <div className="relative w-full max-w-md">
    <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    <input
      type="search"
      placeholder={placeholder}
      className="h-11 w-full rounded-lg border border-line bg-surface pl-10 pr-4 text-sm text-ink outline-none transition placeholder:text-slate-400 focus:border-navy-700 focus:bg-white focus:ring-2 focus:ring-navy-700/15"
    />
  </div>
);

export default SearchBox;
