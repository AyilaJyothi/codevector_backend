async function test() {
  const page1Res = await fetch("http://localhost:5000/products?limit=20&sort=newest");
  const page1 = await page1Res.json();
  console.log("page1 status:", page1Res.status, "count:", page1.count);
  console.log("nextCursor:", page1.nextCursor?.slice(0, 40) + "...");

  if (!page1.nextCursor) {
    console.log("No next cursor");
    return;
  }

  const url = `http://localhost:5000/products?limit=20&sort=newest&cursor=${encodeURIComponent(page1.nextCursor)}`;
  console.log("page2 url length:", url.length);

  const page2Res = await fetch(url);
  const page2 = await page2Res.json();
  console.log("page2 status:", page2Res.status, "count:", page2.count, "success:", page2.success);
  if (!page2.success) console.log("error:", page2.message);
  else console.log("page2 first id:", page2.products[0]?.id);
}

test().catch((e) => console.error(e));
