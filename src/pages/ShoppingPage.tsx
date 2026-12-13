import { api } from "../services/api";
import ItemListPage, { type ItemCollection } from "./ItemListPage";

const collection: ItemCollection = {
  getItems: () => api.getItems(),
  addItem: (name) => api.addItem(name),
  updateItem: (id, patch) => api.updateItem(id, patch),
  deleteItem: (id) => api.deleteItem(id),
};

export default function ShoppingPage() {
  return (
    <ItemListPage
      title="Список покупок 🛒"
      description="наш спільний список"
      placeholder="Наприклад, молоко…"
      emptyMessage="Список порожній. Додайте першу покупку 🍞"
      collection={collection}
    />
  );
}
