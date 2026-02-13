const styles = {
  high: 'bg-green-100 text-green-800 border-green-200',
  medium: 'bg-amber-100 text-amber-800 border-amber-200',
  low: 'bg-red-100 text-red-800 border-red-200',
  none: 'bg-gray-100 text-gray-500 border-gray-200',
};

const labels = {
  high: 'High',
  medium: 'Medium',
  low: 'Low',
  none: 'No Evidence',
};

export default function ConfidenceBadge({ confidence }) {
  const level = confidence || 'none';
  return (
    <span
      className={`inline-block text-[10px] font-semibold px-1.5 py-0.5 rounded border ${styles[level]}`}
    >
      {labels[level]}
    </span>
  );
}
