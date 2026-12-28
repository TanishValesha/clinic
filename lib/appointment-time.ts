const TIME_ZONE = "Asia/Kolkata";

export function assertFutureAppointment(
  appointmentDate: string,
  appointmentTime: string
) {
  const now = new Date();

  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = Object.fromEntries(
    formatter
      .formatToParts(now)
      .map(({ type, value }) => [type, value])
  );

  const today =
    `${parts.year}-${parts.month}-${parts.day}`;

  const currentTime =
    `${parts.hour}:${parts.minute}`;

  const requestedTime = appointmentTime.slice(0, 5);

  if (
    appointmentDate < today ||
    (appointmentDate === today &&
      requestedTime <= currentTime)
  ) {
    throw new Error("APPOINTMENT_IN_PAST");
  }
}

export function assertAppointmentTimeReached(
  appointmentDate: string,
  appointmentTime: string
) {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });

  const parts = formatter.formatToParts(new Date());

  const getPart = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;

  const today =
    `${getPart("year")}-${getPart("month")}-${getPart("day")}`;

  const currentTime =
    `${getPart("hour")}:${getPart("minute")}`;

  const requestedTime = appointmentTime.slice(0, 5);

  if (
    appointmentDate > today ||
    (
      appointmentDate === today &&
      requestedTime > currentTime
    )
  ) {
    throw new Error("APPOINTMENT_TIME_NOT_REACHED");
  }
}