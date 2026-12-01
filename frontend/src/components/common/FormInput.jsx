import React from 'react';

function FormInput({
  id,
  label,
  type = 'text',
  value,
  onChange,
  placeholder = '',
  error = '',
  required = false,
  disabled = false
}) {
  return (
    <div className="form-field">
      {label ? (
        <label className="form-label" htmlFor={id}>
          {label}
        </label>
      ) : null}
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        className={`form-input ${error ? 'form-input-error' : ''}`}
      />
      {error ? <span className="form-error-text">{error}</span> : null}
    </div>
  );
}

export default FormInput;
