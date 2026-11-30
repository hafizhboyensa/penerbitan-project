import {
  IconAlert,
  IconBook,
  IconCheckCircle,
  IconClipboard,
  IconClock,
  IconInbox,
  IconUser,
  IconUsers,
  IconWallet,
} from "../../../components/icons";
import StatCard from "../../../components/ui/StatCard";

const ICONS = {
  inbox: IconInbox,
  clipboard: IconClipboard,
  wallet: IconWallet,
  clock: IconClock,
  book: IconBook,
  check: IconCheckCircle,
  users: IconUsers,
  user: IconUser,
  alert: IconAlert,
};

/** Kelas kolom ditulis statis agar tetap terbaca oleh pemindai Tailwind. */
const KOLOM = {
  4: "xl:grid-cols-4",
  5: "xl:grid-cols-5",
};

const StatGrid = ({ items, columns = 5 }) => (
  <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${KOLOM[columns] ?? KOLOM[5]}`}>
    {items.map((item) => (
      <StatCard
        key={item.label}
        label={item.label}
        value={item.value}
        hint={item.hint}
        tone={item.tone}
        icon={ICONS[item.icon]}
      />
    ))}
  </div>
);

export default StatGrid;
