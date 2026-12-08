const SELECT_CLASS =
  "px-4 py-2.5 bg-white border border-gray-300 rounded-xl text-sm font-semibold text-gray-800 focus:ring-teal-500 focus:border-teal-500 shadow-sm text-center cursor-pointer";

const range = (count: number) =>
  Array.from({ length: count }, (_, i) => i.toString().padStart(2, "0"));

const HOURS = range(24);
const MINUTES = range(60);

type TimeSelectProps = {
  /** Format "HH:MM". */
  value: string;
  onChange: (value: string) => void;
};

/** Pilihan jam dan menit untuk satu waktu. */
export default function TimeSelect({ value, onChange }: TimeSelectProps) {
  const [hour, minute] = value.split(":");

  return (
    <div className="flex items-center gap-1.5">
      <select
        value={hour}
        onChange={(e) => onChange(`${e.target.value}:${minute}`)}
        className={SELECT_CLASS}
      >
        {HOURS.map((val) => (
          <option key={val} value={val}>
            {val}
          </option>
        ))}
      </select>
      <span className="font-bold text-gray-400">:</span>
      <select
        value={minute}
        onChange={(e) => onChange(`${hour}:${e.target.value}`)}
        className={SELECT_CLASS}
      >
        {MINUTES.map((val) => (
          <option key={val} value={val}>
            {val}
          </option>
        ))}
      </select>
    </div>
  );
}
