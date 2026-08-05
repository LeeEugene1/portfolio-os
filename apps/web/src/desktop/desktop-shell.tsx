"use client";

import {
  DndContext,
  DragOverlay,
  PointerSensor,
  type DragEndEvent,
  type DragStartEvent,
  useDraggable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { motion } from "framer-motion";
import { Maximize2, Minimize2, Minus, X } from "lucide-react";
import {
  type CSSProperties,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  appsById,
  desktopApps,
  type AppId,
  type DesktopApp,
} from "./app-definitions";

type WindowState = {
  appId: AppId;
  zIndex: number;
  x: number;
  y: number;
  width: number;
  height: number;
  openOrder: number;
  isMaximized: boolean;
  isMinimized: boolean;
  sourceTitle?: string;
  sourceUrl?: string;
};

type GeekNewsItem = {
  id: string;
  title: string;
  url: string;
  publishedAt: string | null;
};

type ResizeDirection = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

type DragState =
  | {
      kind: "window";
      appId: AppId;
      offsetX: number;
      offsetY: number;
      startX: number;
      startY: number;
      hasMoved: boolean;
    }
  | {
      kind: "resize";
      appId: AppId;
      direction: ResizeDirection;
      startX: number;
      startY: number;
      startWindowX: number;
      startWindowY: number;
      startWidth: number;
      startHeight: number;
      hasMoved: boolean;
    };

type IconPosition = {
  x: number;
  y: number;
};

function createWindowState(
  appId: AppId,
  zIndex: number,
  openOrder: number,
  source?: Pick<WindowState, "sourceTitle" | "sourceUrl">,
): WindowState {
  const app = appsById.get(appId);
  const openOffset = openOrder * 10;

  return {
    appId,
    zIndex,
    x: (app?.defaultPosition.x ?? 0) + openOffset,
    y: (app?.defaultPosition.y ?? 0) + openOffset,
    width: app?.defaultSize.width ?? 480,
    height: app?.defaultSize.height ?? 360,
    openOrder,
    isMaximized: false,
    isMinimized: false,
    ...source,
  };
}

function clampWindowPosition(x: number, y: number) {
  return {
    x: Math.max(12, Math.min(x, window.innerWidth - 120)),
    y: Math.max(12, Math.min(y, window.innerHeight - 104)),
  };
}

function clampValue(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

const initialWindows: WindowState[] = [createWindowState("portfolio", 1, 0)];
const iconOrigin = 24;
const iconStep = 92;
const iconSize = 88;
const iconViewportPadding = 16;
const minimumWindowWidth = 280;
const minimumWindowHeight = 220;
const resizeDirections: ResizeDirection[] = [
  "n",
  "s",
  "e",
  "w",
  "ne",
  "nw",
  "se",
  "sw",
];
function getDefaultIconPositions() {
  const availableHeight =
    typeof window === "undefined"
      ? Number.POSITIVE_INFINITY
      : window.innerHeight - iconOrigin - iconViewportPadding - iconSize;
  const step =
    desktopApps.length > 1
      ? clampValue(
          Math.floor(availableHeight / (desktopApps.length - 1)),
          74,
          iconStep,
        )
      : 0;

  return Object.fromEntries(
    desktopApps.map((app, index) => [
      app.id,
      { x: iconOrigin, y: iconOrigin + index * step },
    ]),
  ) as Record<AppId, IconPosition>;
}

function resizeWindowState(
  dragState: Extract<DragState, { kind: "resize" }>,
  clientX: number,
  clientY: number,
) {
  const deltaX = clientX - dragState.startX;
  const deltaY = clientY - dragState.startY;
  const startRight = dragState.startWindowX + dragState.startWidth;
  const startBottom = dragState.startWindowY + dragState.startHeight;
  const maxRight = window.innerWidth - 12;
  const maxBottom = window.innerHeight - 88;
  let nextX = dragState.startWindowX;
  let nextY = dragState.startWindowY;
  let nextWidth = dragState.startWidth;
  let nextHeight = dragState.startHeight;

  if (dragState.direction.includes("e")) {
    nextWidth = clampValue(
      dragState.startWidth + deltaX,
      minimumWindowWidth,
      maxRight - dragState.startWindowX,
    );
  }

  if (dragState.direction.includes("s")) {
    nextHeight = clampValue(
      dragState.startHeight + deltaY,
      minimumWindowHeight,
      maxBottom - dragState.startWindowY,
    );
  }

  if (dragState.direction.includes("w")) {
    nextX = clampValue(
      dragState.startWindowX + deltaX,
      12,
      startRight - minimumWindowWidth,
    );
    nextWidth = startRight - nextX;
  }

  if (dragState.direction.includes("n")) {
    nextY = clampValue(
      dragState.startWindowY + deltaY,
      12,
      startBottom - minimumWindowHeight,
    );
    nextHeight = startBottom - nextY;
  }

  return {
    x: nextX,
    y: nextY,
    width: nextWidth,
    height: nextHeight,
  };
}

function clampIconPosition(x: number, y: number) {
  return {
    x: Math.max(0, Math.min(x, window.innerWidth - iconSize)),
    y: Math.max(
      0,
      Math.min(y, window.innerHeight - iconSize - iconViewportPadding),
    ),
  };
}

function isMobileViewport() {
  return window.matchMedia("(max-width: 720px)").matches;
}

function useIsMobileViewport() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 720px)");
    const syncViewport = () => setIsMobile(mediaQuery.matches);

    syncViewport();
    mediaQuery.addEventListener("change", syncViewport);

    return () => mediaQuery.removeEventListener("change", syncViewport);
  }, []);

  return isMobile;
}

function DesktopIcon({
  app,
  isActive,
  isFocused,
  isMobile,
  onOpen,
  position,
}: {
  app: DesktopApp;
  isActive: boolean;
  isFocused: boolean;
  isMobile: boolean;
  onOpen: (appId: AppId) => void;
  position: IconPosition;
}) {
  const { attributes, isDragging, listeners, setNodeRef, transform } =
    useDraggable({ id: app.id });
  const Icon = app.icon;

  return (
    <button
      aria-label={`Open ${app.label}`}
      className="desktop-icon"
      data-dragging={isDragging}
      data-focused={isFocused}
      data-running={isActive}
      onClick={() => onOpen(app.id)}
      ref={setNodeRef}
      style={{
        left: position.x,
        top: position.y,
        transform: isMobile ? undefined : CSS.Transform.toString(transform),
      }}
      type="button"
      {...(isMobile ? {} : attributes)}
      {...(isMobile ? {} : listeners)}
    >
      <span className="desktop-icon-tile" aria-hidden="true">
        <Icon size={28} strokeWidth={1.8} />
      </span>
      <span>{app.label}</span>
    </button>
  );
}

function IconGhost({ app }: { app: DesktopApp }) {
  const Icon = app.icon;

  return (
    <div className="desktop-icon desktop-icon-ghost" aria-hidden="true">
      <span className="desktop-icon-tile">
        <Icon size={28} strokeWidth={1.8} />
      </span>
      <span>{app.label}</span>
    </div>
  );
}

function formatFeedDate(value: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return new Intl.DateTimeFormat("ko-KR", {
    month: "short",
    day: "numeric",
  }).format(date);
}

function GeekNewsPopup({
  isLoading,
  items,
  onClose,
}: {
  isLoading: boolean;
  items: GeekNewsItem[];
  onClose: () => void;
}) {
  return (
    <aside className="geeknews-popup" aria-label="GeekNews updates">
      <header>
        <div>
          <p>GeekNews</p>
          <strong>새 소식</strong>
        </div>
        <button aria-label="Close GeekNews updates" onClick={onClose} type="button">
          <X size={16} strokeWidth={2} />
        </button>
      </header>
      <div className="geeknews-popup-list">
        {items.map((item) => (
          <a
            aria-label={`Open GeekNews item: ${item.title}`}
            href={item.url}
            key={item.id}
            rel="noreferrer"
            target="_blank"
          >
            <span>{item.title}</span>
            {formatFeedDate(item.publishedAt) ? (
              <time dateTime={item.publishedAt ?? undefined}>
                {formatFeedDate(item.publishedAt)}
              </time>
            ) : null}
          </a>
        ))}
        {isLoading && items.length === 0 ? (
          <p className="geeknews-popup-status">불러오는 중</p>
        ) : null}
        {!isLoading && items.length === 0 ? (
          <p className="geeknews-popup-status">소식을 불러오지 못했습니다</p>
        ) : null}
      </div>
    </aside>
  );
}

export function DesktopShell() {
  const [windows, setWindows] = useState<WindowState[]>(initialWindows);
  const [iconPositions, setIconPositions] =
    useState<Record<AppId, IconPosition>>(() => getDefaultIconPositions());
  const [geekNewsItems, setGeekNewsItems] = useState<GeekNewsItem[]>([]);
  const [isGeekNewsLoading, setIsGeekNewsLoading] = useState(true);
  const [isGeekNewsPopupOpen, setIsGeekNewsPopupOpen] = useState(true);
  const [nextZIndex, setNextZIndex] = useState(2);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [activeIconId, setActiveIconId] = useState<AppId | null>(null);
  const [nextOpenOrder, setNextOpenOrder] = useState(1);
  const [suppressedClickAppId, setSuppressedClickAppId] =
    useState<AppId | null>(null);
  const [suppressedWindowClickAppId, setSuppressedWindowClickAppId] =
    useState<AppId | null>(null);
  const draggedWindowAppIdRef = useRef<AppId | null>(null);
  const isMobile = useIsMobileViewport();
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 6,
      },
    }),
  );

  useEffect(() => {
    function syncDefaultIconPositions() {
      setIconPositions(getDefaultIconPositions());
    }

    syncDefaultIconPositions();
    window.addEventListener("resize", syncDefaultIconPositions);

    return () => window.removeEventListener("resize", syncDefaultIconPositions);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadGeekNews() {
      try {
        const response = await fetch("/api/geeknews", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("GeekNews feed request failed.");
        }

        const data = (await response.json()) as { items?: GeekNewsItem[] };

        setGeekNewsItems(data.items ?? []);
      } catch {
        if (!controller.signal.aborted) {
          setGeekNewsItems([]);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsGeekNewsLoading(false);
        }
      }
    }

    loadGeekNews();

    return () => controller.abort();
  }, []);

  const visibleWindows = useMemo(
    () => windows.filter((windowState) => !windowState.isMinimized),
    [windows],
  );
  const focusedAppId = useMemo(() => {
    return visibleWindows.reduce<WindowState | null>((focused, windowState) => {
      if (!focused || windowState.zIndex > focused.zIndex) {
        return windowState;
      }

      return focused;
    }, null)?.appId;
  }, [visibleWindows]);
  const orderedWindows = useMemo(() => {
    return [...visibleWindows].sort(
      (first, second) => second.zIndex - first.zIndex,
    );
  }, [visibleWindows]);
  const activeIcon = activeIconId ? appsById.get(activeIconId) : undefined;
  const hasMaximizedWindow = visibleWindows.some(
    (windowState) => windowState.isMaximized,
  );
  const runningAppIds = useMemo(
    () => new Set(windows.map((windowState) => windowState.appId)),
    [windows],
  );
  const minimizedAppIds = useMemo(
    () =>
      new Set(
        windows
          .filter((windowState) => windowState.isMinimized)
          .map((windowState) => windowState.appId),
      ),
    [windows],
  );

  function focusWindow(appId: AppId) {
    setWindows((currentWindows) =>
      currentWindows.map((windowState) =>
        windowState.appId === appId
          ? { ...windowState, zIndex: nextZIndex, isMinimized: false }
          : windowState,
      ),
    );
    setNextZIndex((current) => current + 1);
  }

  function focusOrExpandWindow(appId: AppId) {
    const shouldExpand = isMobileViewport();

    setWindows((currentWindows) =>
      currentWindows.map((windowState) =>
        windowState.appId === appId
          ? {
              ...windowState,
              zIndex: nextZIndex,
              isMaximized: shouldExpand ? true : windowState.isMaximized,
              isMinimized: false,
            }
          : shouldExpand
            ? { ...windowState, isMaximized: false }
            : windowState,
      ),
    );
    setNextZIndex((current) => current + 1);
  }

  function openApp(
    appId: AppId,
    options?: {
      expandOnMobile?: boolean;
      sourceTitle?: string;
      sourceUrl?: string;
    },
  ) {
    const shouldExpand = Boolean(options?.expandOnMobile && isMobileViewport());

    setWindows((currentWindows) => {
      if (currentWindows.some((windowState) => windowState.appId === appId)) {
        return currentWindows.map((windowState) =>
          windowState.appId === appId
            ? {
                ...windowState,
                zIndex: nextZIndex,
                isMaximized: shouldExpand ? true : windowState.isMaximized,
                isMinimized: false,
                sourceTitle: options?.sourceTitle ?? windowState.sourceTitle,
                sourceUrl: options?.sourceUrl ?? windowState.sourceUrl,
              }
            : shouldExpand
              ? { ...windowState, isMaximized: false }
              : windowState,
        );
      }

      const nextWindow = createWindowState(appId, nextZIndex, nextOpenOrder, {
        sourceTitle: options?.sourceTitle,
        sourceUrl: options?.sourceUrl,
      });

      return [
        ...currentWindows.map((windowState) =>
          shouldExpand ? { ...windowState, isMaximized: false } : windowState,
        ),
        { ...nextWindow, isMaximized: shouldExpand },
      ];
    });
    setNextZIndex((current) => current + 1);
    setNextOpenOrder((current) => current + 1);
  }

  function closeApp(appId: AppId) {
    setWindows((currentWindows) =>
      currentWindows.filter((windowState) => windowState.appId !== appId),
    );
  }

  function minimizeApp(appId: AppId) {
    setWindows((currentWindows) =>
      currentWindows.map((windowState) =>
        windowState.appId === appId
          ? { ...windowState, isMinimized: true }
          : windowState,
      ),
    );
  }

  function toggleMaximizeApp(appId: AppId) {
    setWindows((currentWindows) =>
      currentWindows.map((windowState) =>
        windowState.appId === appId
          ? {
              ...windowState,
              zIndex: nextZIndex,
              isMaximized: !windowState.isMaximized,
              isMinimized: false,
            }
          : windowState,
      ),
    );
    setNextZIndex((current) => current + 1);
  }

  function startDrag(
    appId: AppId,
    event: React.PointerEvent<HTMLElement>,
    windowState: WindowState,
  ) {
    event.stopPropagation();

    if (isMobileViewport()) {
      return;
    }

    if (windowState.isMaximized) {
      focusWindow(appId);
      return;
    }

    event.currentTarget.setPointerCapture?.(event.pointerId);
    focusWindow(appId);
    setDragState({
      kind: "window",
      appId,
      offsetX: event.clientX - windowState.x,
      offsetY: event.clientY - windowState.y,
      startX: event.clientX,
      startY: event.clientY,
      hasMoved: false,
    });
  }

  function startResize(
    appId: AppId,
    direction: ResizeDirection,
    event: React.PointerEvent<HTMLElement>,
    windowState: WindowState,
  ) {
    event.preventDefault();
    event.stopPropagation();

    if (isMobileViewport() || windowState.isMaximized) {
      return;
    }

    event.currentTarget.setPointerCapture?.(event.pointerId);
    focusWindow(appId);
    setDragState({
      kind: "resize",
      appId,
      direction,
      startX: event.clientX,
      startY: event.clientY,
      startWindowX: windowState.x,
      startWindowY: windowState.y,
      startWidth: windowState.width,
      startHeight: windowState.height,
      hasMoved: false,
    });
  }

  function dragWindow(event: React.PointerEvent<HTMLElement>) {
    if (!dragState) {
      return;
    }

    const hasMoved =
      dragState.hasMoved ||
      Math.abs(event.clientX - dragState.startX) > 4 ||
      Math.abs(event.clientY - dragState.startY) > 4;
    const nextWindowState =
      dragState.kind === "window"
        ? clampWindowPosition(
            event.clientX - dragState.offsetX,
            event.clientY - dragState.offsetY,
          )
        : resizeWindowState(dragState, event.clientX, event.clientY);

    if (hasMoved !== dragState.hasMoved) {
      draggedWindowAppIdRef.current = dragState.appId;
      setDragState({ ...dragState, hasMoved });
    }
    setWindows((currentWindows) =>
      currentWindows.map((windowState) =>
        windowState.appId === dragState.appId
          ? { ...windowState, ...nextWindowState }
          : windowState,
      ),
    );
  }

  function endDrag(event: React.PointerEvent<HTMLElement>) {
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (draggedWindowAppIdRef.current) {
      setSuppressedWindowClickAppId(draggedWindowAppIdRef.current);
      draggedWindowAppIdRef.current = null;
    }
    setDragState(null);
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveIconId(event.active.id as AppId);
  }

  function handleDragEnd(event: DragEndEvent) {
    const activeId = event.active.id as AppId;
    const hasMoved = Math.abs(event.delta.x) > 4 || Math.abs(event.delta.y) > 4;

    setActiveIconId(null);

    if (!hasMoved) {
      return;
    }

    setSuppressedClickAppId(activeId);
    setIconPositions((currentPositions) => {
      const currentPosition = currentPositions[activeId];

      return {
        ...currentPositions,
        [activeId]: clampIconPosition(
          currentPosition.x + event.delta.x,
          currentPosition.y + event.delta.y,
        ),
      };
    });
  }

  return (
    <main className="desktop-shell" aria-label="Portfolio OS desktop">
      <DndContext
        onDragCancel={() => setActiveIconId(null)}
        onDragEnd={handleDragEnd}
        onDragStart={handleDragStart}
        sensors={sensors}
      >
        <section className="desktop-icons" aria-label="Applications">
          {desktopApps.map((app) => (
            <DesktopIcon
              app={app}
              isMobile={isMobile}
              isActive={runningAppIds.has(app.id)}
              isFocused={focusedAppId === app.id}
              key={app.id}
              onOpen={(appId) => {
                if (suppressedClickAppId === appId) {
                  setSuppressedClickAppId(null);
                  return;
                }

                openApp(appId);
              }}
              position={iconPositions[app.id]}
            />
          ))}
        </section>
        <DragOverlay dropAnimation={null}>
          {activeIcon ? <IconGhost app={activeIcon} /> : null}
        </DragOverlay>
      </DndContext>

      <section
        className="window-layer"
        aria-label="Open windows"
        data-has-maximized={hasMaximizedWindow}
        data-window-count={visibleWindows.length}
      >
        {orderedWindows.map((windowState, stackIndex) => {
          const app = appsById.get(windowState.appId);

          if (!app) {
            return null;
          }

          const Content = app.content;
          const titleId = `${app.id}-window-title`;
          const isFocused = focusedAppId === app.id;

          return (
            <motion.article
              aria-labelledby={titleId}
              className="desktop-window"
              data-app-id={app.id}
              data-focused={isFocused}
              data-maximized={windowState.isMaximized}
              data-stack-index={stackIndex}
              initial={{ opacity: 0, scale: 0.96, y: 16 }}
              key={app.id}
              animate={{
                opacity: 1,
                scale: 1,
                y: 0,
                boxShadow: isFocused
                  ? "10px 10px 0 #202124"
                  : "8px 8px 0 rgba(32, 33, 36, 0.9)",
              }}
              onClick={() => {
                if (suppressedWindowClickAppId === app.id) {
                  setSuppressedWindowClickAppId(null);
                  return;
                }

                if (isMobileViewport()) {
                  focusOrExpandWindow(app.id);
                }
              }}
              onPointerDown={() => {
                if (!isMobileViewport()) {
                  focusWindow(app.id);
                }
              }}
              role="dialog"
              style={{
                height: windowState.isMaximized ? undefined : windowState.height,
                left: windowState.isMaximized ? undefined : windowState.x,
                top: windowState.isMaximized ? undefined : windowState.y,
                width: windowState.isMaximized ? undefined : windowState.width,
                zIndex: isFocused ? windowState.zIndex + 100 : windowState.zIndex,
                "--stack-index": stackIndex,
                "--stack-offset": `${stackIndex * 10}px`,
                "--stack-lift": `${stackIndex * -18}px`,
              } as CSSProperties}
              transition={{ duration: 0.18, ease: "easeOut" }}
            >
              <header
                className="window-titlebar"
                onPointerDown={(event) =>
                  startDrag(app.id, event, windowState)
                }
                onPointerMove={dragWindow}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
              >
                <div>
                  <span className="window-status" aria-hidden="true" />
                  <h1 id={titleId}>{app.title}</h1>
                </div>
                <div className="window-controls">
                  <button
                    aria-label={`Minimize ${app.label}`}
                    className="window-control window-minimize"
                    onClick={(event) => {
                      event.stopPropagation();
                      minimizeApp(app.id);
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                    type="button"
                  >
                    <Minus size={16} strokeWidth={2} />
                  </button>
                  <button
                    aria-label={
                      windowState.isMaximized
                        ? `Restore ${app.label}`
                        : `Maximize ${app.label}`
                    }
                    className="window-control window-maximize"
                    onClick={(event) => {
                      event.stopPropagation();
                      toggleMaximizeApp(app.id);
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                    type="button"
                  >
                    {windowState.isMaximized ? (
                      <Minimize2 size={15} strokeWidth={2} />
                    ) : (
                      <Maximize2 size={15} strokeWidth={2} />
                    )}
                  </button>
                  <button
                    aria-label={`Close ${app.label}`}
                    className="window-control window-close"
                    onClick={(event) => {
                      event.stopPropagation();
                      closeApp(app.id);
                    }}
                    onPointerDown={(event) => event.stopPropagation()}
                    type="button"
                  >
                    <X size={16} strokeWidth={2} />
                  </button>
                </div>
              </header>
              <div className="window-body">
                <Content
                  isMaximized={windowState.isMaximized}
                  sourceTitle={windowState.sourceTitle}
                  sourceUrl={windowState.sourceUrl}
                />
              </div>
              {resizeDirections.map((direction) => (
                <button
                  aria-label={`Resize ${app.label} ${direction}`}
                  className={`window-resize-handle window-resize-${direction}`}
                  key={direction}
                  onClick={(event) => event.stopPropagation()}
                  onPointerCancel={endDrag}
                  onPointerDown={(event) =>
                    startResize(app.id, direction, event, windowState)
                  }
                  onPointerMove={dragWindow}
                  onPointerUp={endDrag}
                  tabIndex={-1}
                  type="button"
                />
              ))}
            </motion.article>
          );
        })}
      </section>

      {isGeekNewsPopupOpen ? (
        <GeekNewsPopup
          isLoading={isGeekNewsLoading}
          items={geekNewsItems}
          onClose={() => setIsGeekNewsPopupOpen(false)}
        />
      ) : null}

      <div className="dock-zone">
        <nav className="app-dock" aria-label="Running applications">
          {desktopApps.map((app) => {
            const Icon = app.icon;
            const isRunning = runningAppIds.has(app.id);
            const isMinimized = minimizedAppIds.has(app.id);
            const isFocused = focusedAppId === app.id;

            return (
              <button
                aria-label={`Dock ${app.label}: ${isRunning ? "focus" : "open"}`}
                className="dock-icon"
                data-focused={isFocused}
                data-minimized={isMinimized}
                data-running={isRunning}
                key={app.id}
                onClick={() => openApp(app.id)}
                title={app.label}
                type="button"
              >
                <Icon size={22} strokeWidth={1.9} />
                <span>{app.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </main>
  );
}
