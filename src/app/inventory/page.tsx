import InventoryManager from "@/components/InventoryManager";

export default function InventoryPage() {
  return (
    <section className="min-h-screen bg-surface px-5 pb-16 pt-28 md:px-8">
      <div className="mx-auto max-w-6xl">
        <InventoryManager />
      </div>
    </section>
  );
}
