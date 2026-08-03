import { NextResponse } from "next/server";

const geekNewsFeedUrl = "https://news.hada.io/rss/news";
const oneWeekInMilliseconds = 7 * 24 * 60 * 60 * 1000;
const maxFeedItems = 30;

type GeekNewsItem = {
  id: string;
  title: string;
  url: string;
  publishedAt: string | null;
};

function decodeXml(value: string) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .trim();
}

function getTagValue(entry: string, tagName: string) {
  const match = entry.match(new RegExp(`<${tagName}[^>]*>([\\s\\S]*?)</${tagName}>`, "i"));

  return match ? decodeXml(match[1]) : "";
}

function getLink(entry: string) {
  const hrefMatch = entry.match(/<link[^>]*href=["']([^"']+)["']/i);

  if (hrefMatch) {
    return decodeXml(hrefMatch[1]);
  }

  return getTagValue(entry, "link");
}

function parseGeekNewsFeed(xml: string): GeekNewsItem[] {
  const entries = xml.match(/<entry[\s\S]*?<\/entry>/gi) ?? [];
  const oneWeekAgo = Date.now() - oneWeekInMilliseconds;

  return entries
    .map((entry, index) => {
      const url = getLink(entry);
      const title = getTagValue(entry, "title");

      if (!title || !url) {
        return null;
      }

      return {
        id: getTagValue(entry, "id") || `${url}-${index}`,
        title,
        url,
        publishedAt: getTagValue(entry, "updated") || getTagValue(entry, "published") || null,
      };
    })
    .filter((item): item is GeekNewsItem => Boolean(item))
    .filter((item) => {
      if (!item.publishedAt) {
        return true;
      }

      const publishedTime = new Date(item.publishedAt).getTime();

      return Number.isNaN(publishedTime) || publishedTime >= oneWeekAgo;
    })
    .slice(0, maxFeedItems);
}

export async function GET() {
  try {
    const response = await fetch(geekNewsFeedUrl, {
      headers: {
        Accept: "application/atom+xml, application/xml, text/xml",
      },
      next: {
        revalidate: 300,
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { items: [], error: "GeekNews feed request failed." },
        { status: 502 },
      );
    }

    const xml = await response.text();

    return NextResponse.json({
      items: parseGeekNewsFeed(xml),
    });
  } catch {
    return NextResponse.json(
      { items: [], error: "GeekNews feed is unavailable." },
      { status: 502 },
    );
  }
}
