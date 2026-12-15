import type { Room } from "../types";
import { createFollowerBadge } from "./follower-badge";

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/** "59 mins" / "3.1 hrs", like the site's own cards. */
function formatOnline(
  startTimestamp: number | null,
  nowSeconds: number,
): string {
  if (startTimestamp === null) return "";
  const mins = Math.max(0, Math.round((nowSeconds - startTimestamp) / 60));
  return mins < 60 ? `${mins} mins` : `${(mins / 60).toFixed(1)} hrs`;
}

/**
 * Builds a card with the site's own class names, so it picks up the native look.
 * All room data is inserted as text, never as HTML.
 */
export function createRoomCard(room: Room, nowSeconds: number): HTMLLIElement {
  const href = `/${encodeURIComponent(room.username)}/`;
  const card = el("li", "RoomCard RoomCard--SrchEvlv");

  const thumb = el("a", "RoomCardThumbnail");
  thumb.href = href;
  const img = el("img", "RoomCardThumbnail__image");
  img.width = 180;
  img.height = 101;
  img.loading = "lazy";
  img.alt = room.username;
  if (room.img) img.src = room.img;
  thumb.append(img);
  if (room.numFollowers >= 0)
    thumb.append(createFollowerBadge(room.numFollowers));
  if (room.isNew) {
    const labels = el("div", "RoomCardThumbnail__labelContainer");
    labels.append(
      el(
        "div",
        "RoomCardThumbnailLabel thumbnail_label thumbnail_label_c_new",
        "NEW",
      ),
    );
    thumb.append(labels);
  }

  const details = el("div", "RoomCardDetails");
  const title = el("div", "cardTitle title");
  const name = el("a", undefined, room.username);
  name.href = href;
  title.append(name);
  if (room.age !== null) {
    const ageBox = el("div", "age_gender_container");
    ageBox.append(el("span", "age", String(room.age)));
    title.append(ageBox);
  }

  const subject = el("ul", "RoomCardSubject");
  subject.title = room.subject;
  subject.append(el("li", undefined, room.subject));

  const info = el("ul", "sub-info");
  info.append(el("li", "location", room.location));
  const cams = el("li", "cams");
  const online = formatOnline(room.startTimestamp, nowSeconds);
  if (online)
    cams.append(el("span", "time", online), el("span", "comma", ", "));
  cams.append(
    el("span", "viewers", `${room.numUsers.toLocaleString("en-US")} viewers`),
  );
  info.append(cams);

  details.append(title, subject, info);
  card.append(thumb, details);
  return card;
}
