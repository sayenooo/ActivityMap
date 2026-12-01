#include "../esp32/activitymap_checkin/device_feedback_v304.h"
#include <cassert>
#include <cstring>
int main() {
  assert(std::strstr(deviceFeedbackV304(409,"CARD_NOT_LINKED"),"unknown or revoked"));
  assert(std::strstr(deviceFeedbackV304(409,"NOT_JOINED"),"not joined"));
  assert(std::strstr(deviceFeedbackV304(409,"WINDOW_CLOSED"),"window closed"));
  assert(std::strstr(deviceFeedbackV304(409,"STALE_ASSIGNMENT"),"assignment changed"));
  assert(std::strstr(deviceFeedbackV304(403,"DEVICE_DENIED"),"authorization"));
  assert(std::strstr(deviceFeedbackV304(503,"anything"),"check app or retry"));
  assert(std::strstr(deviceFeedbackV304(200,"CARD_NOT_LINKED"),"Unexpected"));
  assert(!std::strstr(deviceFeedbackV304(409,"PRIVATE_SECRET"),"PRIVATE_SECRET"));
  assert(std::strstr(deviceFeedbackV304(0,nullptr),"NOT confirmed"));
}
