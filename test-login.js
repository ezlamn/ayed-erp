async function test() {
  try {
    const res = await fetch('http://localhost:3001/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'superadmin@ayed.academy', password: 'AyedSuperAdmin2026!' })
    });
    console.log(res.status, await res.text());
  } catch (err) {
    console.error(err);
  }
}
test();
