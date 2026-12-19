import assert from "node:assert/strict";
import test from "node:test";
import {
  captionTitle,
  mapsPlaceFromUrl,
  parseHtmlMeta,
  suggestFromMeta,
} from "../src/lib/link-preview.ts";

test("reads Open Graph tags and decodes entities", () => {
  const meta = parseHtmlMeta(`<html><head>
    <title>Fallback</title>
    <meta property="og:title" content="Mie Gacoan &amp; friends">
    <meta content="Pedas level 3 &#39;wajib&#39;" property="og:description" />
    <meta property="og:image" content="https://cdn.example.com/a.jpg">
  </head><body></body></html>`);
  assert.equal(meta.title, "Mie Gacoan & friends");
  assert.equal(meta.description, "Pedas level 3 'wajib'");
  assert.equal(meta.image, "https://cdn.example.com/a.jpg");
});

test("uses the post text instead of the account name for Threads and Instagram", () => {
  const threads = suggestFromMeta(
    {
      title: "Hisyam (@hisyam) on Threads",
      description:
        "Croissant almond paling enak di Jaksel! Antri 20 menit tapi worth it #kuliner #jakarta",
      image: "https://scontent.cdninstagram.com/x.jpg",
      siteName: "Threads",
      author: "",
    },
    "threads",
  );
  assert.equal(threads.title, "Croissant almond paling enak di Jaksel");
  assert.equal(threads.note, "Antri 20 menit tapi worth it");
  assert.doesNotMatch(threads.note, /#kuliner/);
  assert.equal(threads.image, "https://scontent.cdninstagram.com/x.jpg");

  const instagram = suggestFromMeta(
    {
      title: 'Kuliner Jakarta on Instagram: "Sate taichan Senayan"',
      description:
        '1,204 likes, 33 comments - kulinerjkt on December 1, 2026: "Sate taichan Senayan, buka sampai jam 2 pagi".',
      image: "",
      siteName: "Instagram",
      author: "",
    },
    "instagram",
  );
  assert.equal(instagram.title, "Sate taichan Senayan, buka sampai jam 2 pagi");
});

test("TikTok oEmbed captions become a short title", () => {
  const tiktok = suggestFromMeta(
    {
      title:
        "Nyobain bakso mercon yang viral itu 🔥 ternyata pedesnya gila banget, kuahnya juga gurih parah #bakso #fyp",
      description: "",
      image: "https://p16-sign.tiktokcdn.com/t.jpg",
      siteName: "",
      author: "foodie",
    },
    "tiktok",
  );
  assert.ok(tiktok.title.length <= 81);
  assert.match(tiktok.title, /^Nyobain bakso mercon/);
});

test("Google Maps links give a place name", () => {
  assert.equal(
    mapsPlaceFromUrl(
      "https://www.google.com/maps/place/Bakmi+GM+Blok+M,+Jl.+Melawai/@-6.24,106.79,17z",
    ),
    "Bakmi GM Blok M",
  );
  assert.equal(mapsPlaceFromUrl("https://maps.google.com/?q=-6.2,106.8"), "");
  const maps = suggestFromMeta(
    { title: "Google Maps", description: "", image: "", siteName: "", author: "" },
    "maps",
    "https://www.google.com/maps/place/Sushi+Tei+PIK/@-6.1,106.7,17z",
  );
  assert.equal(maps.place, "Sushi Tei PIK");
  assert.equal(maps.title, "");
});

test("ignores generic login titles and non-https images", () => {
  const result = suggestFromMeta(
    {
      title: "Instagram",
      description: "",
      image: "http://insecure/x.jpg",
      siteName: "",
      author: "",
    },
    "instagram",
  );
  assert.equal(result.title, "");
  assert.equal(result.image, "");
  assert.equal(captionTitle("#food #yum"), "");
});
