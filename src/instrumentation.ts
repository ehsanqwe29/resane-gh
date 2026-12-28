export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { bootstrap } = await import("@/lib/bootstrap");
    try {
      await bootstrap();
      console.log(JSON.stringify({ level: "info", msg: "bootstrap complete" }));
    } catch (err) {
      console.error(JSON.stringify({ level: "error", msg: "bootstrap failed", error: String(err) }));
    }
  }
}
