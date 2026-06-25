const { chromium } = await import("playwright");
const path = await import("path");

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 375, height: 812 } });

await page.goto("file://" + "/Users/weup/Documents/Genban/faq-preview.html", { waitUntil: "networkidle" });

// Scroll through the page and take screenshots
await page.screenshot({ path: "/Users/weup/Documents/Genban/mobile-hero.png", fullPage: false });

// Scroll to features
await page.evaluate(() => document.querySelector(".features").scrollIntoView());
await page.waitForTimeout(500);
await page.screenshot({ path: "/Users/weup/Documents/Genban/mobile-features.png", fullPage: false });

// Scroll to demo
await page.evaluate(() => document.querySelector(".demo").scrollIntoView());
await page.waitForTimeout(500);
await page.screenshot({ path: "/Users/weup/Documents/Genban/mobile-demo.png", fullPage: false });

// Scroll to pricing
await page.evaluate(() => document.querySelector(".pricing").scrollIntoView());
await page.waitForTimeout(500);
await page.screenshot({ path: "/Users/weup/Documents/Genban/mobile-pricing.png", fullPage: false });

// Scroll to FAQ
await page.evaluate(() => document.querySelector(".faq").scrollIntoView());
await page.waitForTimeout(500);
await page.screenshot({ path: "/Users/weup/Documents/Genban/mobile-faq.png", fullPage: false });

// Open first FAQ item
await page.evaluate(() => document.querySelector(".faq-item").setAttribute("open", ""));
await page.waitForTimeout(300);
await page.screenshot({ path: "/Users/weup/Documents/Genban/mobile-faq-open.png", fullPage: false });

// Footer
await page.evaluate(() => document.querySelector(".footer").scrollIntoView());
await page.waitForTimeout(500);
await page.screenshot({ path: "/Users/weup/Documents/Genban/mobile-footer.png", fullPage: false });

await browser.close();
nodeRepl.write("Mobile screenshots captured: hero, features, demo, pricing, faq, faq-open, footer");
