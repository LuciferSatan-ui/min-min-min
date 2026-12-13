import { api } from "../services/api";
import ItemListPage, { type ItemCollection } from "./ItemListPage";

const collection: ItemCollection = {
  getItems: () => api.getMenuItems(),
  addItem: (name) => api.addMenuItem(name),
  updateItem: (id, patch) => api.updateMenuItem(id, patch),
  deleteItem: (id) => api.deleteMenuItem(id),
};

export default function MenuPage() {
  return (
    <ItemListPage
      title="Меню 🍽️"
      description="наш спільний список страв"
      placeholder="Наприклад, борщ…"
      emptyMessage="Меню порожнє. Додайте першу страву 🍽️"
      collection={collection}
    />
  );
}
