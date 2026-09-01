const CATEGORIES = [
  { value: "Wallet/Purse", label: "Wallet / Purse", labelNe: "पर्स" },
  { value: "Bag", label: "Bag", labelNe: "झोला" },
  { value: "Mobile Phone", label: "Mobile Phone", labelNe: "मोबाइल फोन" },
  { value: "Electronics", label: "Electronics", labelNe: "इलेक्ट्रोनिक्स" },
  { value: "Documents/ID", label: "Documents / ID", labelNe: "कागजात / परिचयपत्र" },
  { value: "Jewelry", label: "Jewelry", labelNe: "गहना" },
  { value: "Keys", label: "Keys", labelNe: "साँचो" },
  { value: "Pet", label: "Pet", labelNe: "पाल्तु जनावर" },
  { value: "Bicycle/Vehicle", label: "Bicycle / Vehicle", labelNe: "साइकल / सवारी" },
  { value: "Other", label: "Other", labelNe: "अन्य" },
];

export default function CategorySelect({
  name,
  required,
  defaultValue,
}: {
  name: string;
  required?: boolean;
  defaultValue?: string;
}) {
  return (
    <select name={name} required={required} defaultValue={defaultValue ?? ""} className="input">
      <option value="" disabled>
        Select / छान्नुहोस्
      </option>
      {CATEGORIES.map((c) => (
        <option key={c.value} value={c.value}>
          {c.label} / {c.labelNe}
        </option>
      ))}
    </select>
  );
}
