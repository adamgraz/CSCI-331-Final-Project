"use client";

// Search box that submits its form on every keystroke, so the list narrows as you
// type. Used inside a next/form <Form>, which turns the submit into a client-side
// navigation instead of a full page reload. Without JavaScript it's a normal input.
export default function SearchInput(props) {
  return <input {...props} onChange={(e) => e.currentTarget.form.requestSubmit()} />;
}
