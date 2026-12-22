"use client";

import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { useState, useTransition } from "react";
import { finishSignIn, finishSignUp, startSignIn, startSignUp } from "@/app/passkey-actions";

export function Passkey() {
  const [note, setNote] = useState(""), [busy, start] = useTransition();
  const run = (job: () => Promise<boolean>) =>
    start(async () => {
      setNote("");
      try {
        if (!(await job())) setNote("That passkey was not recognised. Make a new one.");
      } catch (error) {
        setNote((error as Error).name === "NotAllowedError" ? "Cancelled. Nothing was saved." : "That did not work on this device. Orders still open from their own links.");
      }
    });
  return (
    <div className="grid max-w-3xl gap-6 md:grid-cols-2">
      <form className="rounded-[24px] bg-paper p-6" onSubmit={(e) => { e.preventDefault(); const name = String(new FormData(e.currentTarget).get("name")); run(async () => finishSignUp(await startRegistration({ optionsJSON: await startSignUp(name) }))); }}>
        <h2 className="text-[1.7rem]">New here</h2>
        <p className="mt-2 mb-4 text-soft">Your phone makes a key and keeps it. You open it with the same finger, face or PIN that opens your phone.</p>
        <label className="label" htmlFor="pk-name">What should we call you</label>
        <input id="pk-name" name="name" required maxLength={60} autoComplete="nickname" className="field" />
        <button className="btn btn-dark mt-4" disabled={busy}>Make a passkey</button>
      </form>
      <div className="rounded-[24px] bg-mint p-6">
        <h2 className="text-[1.7rem]">Been here before</h2>
        <p className="mt-2 mb-4">Use the passkey you made earlier.</p>
        <button className="btn btn-dark" disabled={busy} onClick={() => run(async () => finishSignIn(await startAuthentication({ optionsJSON: await startSignIn() })))}>Sign in</button>
      </div>
      <p role="alert" className="font-semibold text-chilli md:col-span-2">{note}</p>
    </div>
  );
}
