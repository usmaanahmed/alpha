import { io } from "socket.io-client";
import type { Socket } from "socket.io-client";

// The open line to the server.
//
// axios talks to ".../api", but the socket connects to the server ITSELF,
// so we cut the "/api" off the end of the same address. That way changing
// VITE_API_URL keeps both of them pointing at the same place.
//
// VITE_API_URL is normally just "/api", which means "the same address this
// page came from". Cutting "/api" away then leaves nothing, and nothing is
// exactly what socket.io wants to hear: with no address it connects back to
// the page it is running on. That is what also makes it work on a phone.
function getServerUrl() {
  const apiUrl = import.meta.env.VITE_API_URL || "/api";

  if (apiUrl.startsWith("/")) {
    return undefined;
  }

  if (apiUrl.endsWith("/api")) {
    // "http://localhost:5001/api" -> "http://localhost:5001"
    return apiUrl.slice(0, apiUrl.length - 4);
  }

  return apiUrl;
}

// One single socket for the whole app. It lives outside the component, so
// moving from one page to another does not open a second line.
let socket: Socket | null = null;

// Open the line (or give back the one that is already open).
//
// withCredentials: true is the same idea as in axiosClient: it tells the
// browser to send the httpOnly login cookie with the connection, and that
// cookie is how the server knows which user is on the other end.
export function connectSocket() {
  if (!socket) {
    const serverUrl = getServerUrl();

    // "websocket" first: it is one open line and needs no repeated asking.
    // If the network (or a proxy) refuses it, socket.io falls back to
    // "polling" by itself, so nothing is lost by trying it first.
    const options = {
      withCredentials: true,
      transports: ["websocket", "polling"],
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    };

    const newSocket = serverUrl ? io(serverUrl, options) : io(options);
    socket = newSocket;

    newSocket.on("connect", () => {
      if (import.meta.env.DEV) {
        console.log("[socket] connected");
      }
    });

    // socket.io reconnects by itself when the line DROPS (the server
    // restarted, the wifi blinked). But when the server REFUSES the
    // connection (the login check said no) it gives up for good, and the
    // bell would stay silent until the page is refreshed. So we try again
    // ourselves, as long as this is still the socket of the app (logout
    // sets it to null, and then nobody should keep knocking).
    newSocket.on("connect_error", (error) => {
      console.warn("[socket] could not connect:", error.message);

      if (!newSocket.active) {
        setTimeout(() => {
          if (socket === newSocket) {
            newSocket.connect();
          }
        }, 5000);
      }
    });
  }

  return socket;
}

// Close the line. We call this on logout, so the next person who logs in
// on this computer opens a fresh connection with their own cookie.
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
