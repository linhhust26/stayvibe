"use client";

import { useEffect, useRef, useState } from "react";
import { Client } from "@stomp/stompjs";
import type { BookingEvent } from "@/types/booking";

export type StreamConnectionState = "connecting" | "connected" | "reconnecting" | "error";

function websocketUrl() {
  const configured = process.env.NEXT_PUBLIC_STAYVIBE_WS_URL;
  const target = new URL(configured || (window.location.port === "3000" ? "http://localhost:8080/ws" : "/ws"), window.location.href);
  if (target.protocol === "https:") target.protocol = "wss:";
  if (target.protocol === "http:") target.protocol = "ws:";
  return target.href;
}

/**
 * Kết nối STOMP tới Spring Boot và nhận sự kiện đặt phòng của một chi nhánh.
 *
 * Luồng: BookingService ─(after commit)─▶ RabbitMQ hotel.notification.queue ─▶ HotelNotificationConsumer
 *        ─▶ SimpMessagingTemplate ─▶ /topic/hotels.{hotelId}.bookings ─▶ hook này.
 *
 * Access token Keycloak được gửi trong frame CONNECT (trình duyệt không đặt được header Authorization cho WebSocket);
 * beforeConnect luôn đọc token mới nhất nên lần tự kết nối lại dùng token đã được NextAuth làm mới.
 */
export function useHotelBookingStream(
  hotelId: number,
  accessToken: string | undefined,
  onEvent: (event: BookingEvent) => void,
  synchronize: () => void,
) {
  const [connectionState, setConnectionState] = useState<StreamConnectionState>("connecting");
  const [errorMessage, setErrorMessage] = useState<string>();
  const accessTokenRef = useRef(accessToken);
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    accessTokenRef.current = accessToken;
  }, [accessToken]);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  const hasToken = Boolean(accessToken);

  useEffect(() => {
    if (!hasToken) {
      return;
    }
    const client = new Client({
      brokerURL: websocketUrl(),
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      beforeConnect: () => {
        client.connectHeaders = { Authorization: `Bearer ${accessTokenRef.current ?? ""}` };
      },
      onConnect: () => {
        setConnectionState("connected");
        setErrorMessage(undefined);
        client.subscribe(`/topic/hotels.${hotelId}.bookings`, (message) => {
          onEventRef.current(JSON.parse(message.body) as BookingEvent);
        });
        synchronize();
      },
      onStompError: (frame) => {
        setConnectionState("error");
        setErrorMessage(frame.headers.message ?? "Máy chủ từ chối kết nối");
      },
      onWebSocketClose: () => {
        setConnectionState((current) => (current === "error" ? current : "reconnecting"));
      },
    });
    client.activate();
    return () => {
      void client.deactivate();
    };
  }, [hotelId, hasToken, synchronize]);

  return { connectionState, errorMessage };
}
