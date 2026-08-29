export default function GenderSelect({ name, required }: { name: string; required?: boolean }) {
  return (
    <select name={name} required={required} defaultValue="" className="input">
      <option value="" disabled>
        Select / छान्नुहोस्
      </option>
      <option value="Male">Male / पुरुष</option>
      <option value="Female">Female / महिला</option>
      <option value="Other">Other / अन्य</option>
    </select>
  );
}
