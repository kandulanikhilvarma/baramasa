"use server";

import { generateAuthenticationOptions, generateRegistrationOptions, verifyAuthenticationResponse, verifyRegistrationResponse, type AuthenticationResponseJSON, type AuthenticatorTransport, type RegistrationResponseJSON } from "@simplewebauthn/server";
import { revalidatePath } from "next/cache";
import { allow, sql } from "@/lib/server/db";
import { clearCookie, currentUser, readCookie, setCookie, visitor } from "@/lib/server/session";
import { site } from "@/lib/site";

const rpID = () => new URL(site.url).hostname;
const MONTH = 30 * 86_400;
const you = () => revalidatePath("/[lang]/you", "page");
const guard = async () => {
  if (!(await allow(`passkey:${await visitor()}`, 20, 600))) throw new Error("too many tries");
};

export async function startSignUp(name: string) {
  await guard();
  const clean = String(name).trim().slice(0, 60);
  if (!clean) throw new Error("name missing");
  const options = await generateRegistrationOptions({ rpName: site.name, rpID: rpID(), userName: clean, attestationType: "none", authenticatorSelection: { residentKey: "required", userVerification: "preferred" } });
  await setCookie("signup", JSON.stringify({ challenge: options.challenge, name: clean }), 300);
  return options;
}

export async function finishSignUp(response: RegistrationResponseJSON): Promise<boolean> {
  await guard();
  const saved = await readCookie("signup");
  await clearCookie("signup");
  if (!saved) return false;
  const { challenge, name } = JSON.parse(saved) as { challenge: string; name: string };
  const check = await verifyRegistrationResponse({ response, expectedChallenge: challenge, expectedOrigin: site.url, expectedRPID: rpID(), requireUserVerification: false });
  if (!check.verified) return false;
  const { credential } = check.registrationInfo;
  const [row] = await sql()`
    with u as (insert into users (name) values (${name}) returning id)
    insert into credentials (id, user_id, public_key, counter, transports)
    select ${credential.id}, u.id, ${Buffer.from(credential.publicKey).toString("base64url")}, ${credential.counter}, ${credential.transports ?? []} from u returning user_id`;
  await setCookie("me", row.user_id, MONTH);
  you();
  return true;
}

export async function startSignIn() {
  await guard();
  const options = await generateAuthenticationOptions({ rpID: rpID(), userVerification: "preferred" });
  await setCookie("signin", options.challenge, 300);
  return options;
}

export async function finishSignIn(response: AuthenticationResponseJSON): Promise<boolean> {
  await guard();
  const challenge = await readCookie("signin");
  await clearCookie("signin");
  const [c] = await sql()`select id, user_id, public_key, counter, transports from credentials where id = ${String(response?.id)}`;
  if (!challenge || !c) return false;
  const check = await verifyAuthenticationResponse({
    response, expectedChallenge: challenge, expectedOrigin: site.url, expectedRPID: rpID(), requireUserVerification: false,
    credential: { id: c.id, publicKey: new Uint8Array(Buffer.from(c.public_key, "base64url")), counter: Number(c.counter), transports: c.transports as AuthenticatorTransport[] },
  });
  if (!check.verified) return false;
  await sql()`update credentials set counter = ${check.authenticationInfo.newCounter} where id = ${c.id}`;
  await setCookie("me", c.user_id, MONTH);
  you();
  return true;
}

export async function signOut() {
  await clearCookie("me");
  you();
}

/** Removes the account and its passkeys. Orders stay reachable by their own links until they are deleted. */
export async function forgetMe() {
  const id = await currentUser();
  if (id) await sql()`select forget_user(${id}::uuid)`;
  await signOut();
}
