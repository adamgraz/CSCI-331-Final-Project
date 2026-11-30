"use client";

import Form from "next/form";

// Filter form that submits itself whenever any field changes, so a list updates as
// you type or pick an option. Change events from every input and select inside bubble
// up to the form. next/form turns the submit into a client-side navigation instead of
// a full page reload, and replace stops each change from adding a Back button entry.
// Without JavaScript it's a normal form, so keep a submit button inside it.
export default function AutoSubmitForm(props) {
  return <Form {...props} replace onChange={(e) => e.currentTarget.requestSubmit()} />;
}
