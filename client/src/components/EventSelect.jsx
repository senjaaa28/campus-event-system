// Dropdown pilih event, dipakai bersama oleh kartu Scan QR dan form check-in manual.
export default function EventSelect({ events, value, onChange, disabled }) {
  return (
    <label>
      Event
      <select value={value} onChange={(e) => onChange(e.target.value)} disabled={disabled} required>
        <option value="">Pilih event...</option>
        {(events || []).map((ev) => (
          <option key={ev.id} value={ev.id}>
            {ev.title}
          </option>
        ))}
      </select>
    </label>
  )
}
