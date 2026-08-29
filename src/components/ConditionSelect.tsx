export default function ConditionSelect({ name, required }: { name: string; required?: boolean }) {
  return (
    <select name={name} required={required} defaultValue="" className="input">
      <option value="" disabled>
        Select / छान्नुहोस्
      </option>
      <option value="ALIVE">Alive / जीवित</option>
      <option value="DECEASED">Deceased / मृत्यु भएको</option>
    </select>
  );
}
