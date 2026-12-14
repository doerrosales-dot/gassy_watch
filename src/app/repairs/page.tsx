import StaffRepairsQueue from "@/components/StaffRepairsQueue";

export default function RepairsPage() {
  return (
    <section className="min-h-screen bg-surface px-5 pb-16 pt-28 md:px-8 xl:px-10">
      <div className="mx-auto w-full max-w-[96rem]">
        <StaffRepairsQueue />
      </div>
    </section>
  );
}
