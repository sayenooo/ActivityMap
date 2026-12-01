#pragma once
#include <cstring>

// Human feedback only. No upstream error strings or private data are displayed.
inline const char* deviceFeedbackV304(int status, const char* code) {
  if (!code) code = "";
  if (status == 409 && std::strcmp(code, "CARD_NOT_LINKED") == 0)
    return "Card unknown or revoked. Arrival NOT confirmed.";
  if (status == 409 && std::strcmp(code, "NOT_JOINED") == 0)
    return "Participant has not joined. Arrival NOT confirmed.";
  if (status == 409 && std::strcmp(code, "WINDOW_CLOSED") == 0)
    return "Check-in window closed. Arrival NOT confirmed.";
  if (status == 409 && std::strcmp(code, "STALE_ASSIGNMENT") == 0)
    return "Station assignment changed. Arrival NOT confirmed.";
  if (status == 401 || status == 403)
    return "Device authorization rejected. Arrival NOT confirmed.";
  if (status == 422)
    return "Invalid check-in request. Arrival NOT confirmed.";
  if (status >= 500 || status <= 0)
    return "Service/network unavailable. Arrival NOT confirmed by station; check app or retry.";
  return "Unexpected or rejected response. Arrival NOT confirmed by station; check app.";
}
