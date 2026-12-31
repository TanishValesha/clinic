/**
 * Two columns on wide screens. Otherwise they are mixed into one, so a section
 * can come first on phones with a negative order.
 */
export function AppointmentColumns({
  main,
  aside,
}: {
  main: React.ReactNode;
  aside: React.ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col gap-6 px-4 pt-6 pb-[93px] md:px-7 md:pb-8 lg:flex-row lg:gap-0 lg:p-0">
      <div className="contents lg:flex lg:min-w-0 lg:flex-1 lg:flex-col lg:gap-8 lg:border-r lg:px-7 lg:pt-6 lg:pb-8">
        {main}
      </div>
      <div className="contents lg:flex lg:w-[380px] lg:shrink-0 lg:flex-col lg:gap-7 lg:px-7 lg:pt-6 lg:pb-8">
        {aside}
      </div>
    </div>
  );
}
