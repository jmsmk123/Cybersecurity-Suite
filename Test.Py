import tkinter as tk
from tkinter import messagebox, ttk


tennis_balls = {"Penn": 1, "Wilson": 1, "Dunlop": 4, "Head": 2, "Babolat": 3}
ski_poles = {"Leki": 3, "Black Diamond": 1, "Komperdell": 2}


def add_product_selector(parent, title, inventory):
    frame = ttk.LabelFrame(parent, text=title, padding=10)
    frame.pack(fill="x", padx=12, pady=6)

    brand = tk.StringVar(value=next(iter(inventory)))
    quantity = tk.StringVar(value="1")

    ttk.Label(frame, text="Brand:").grid(row=0, column=0, padx=(0, 6))
    brand_picker = ttk.Combobox(
        frame, textvariable=brand, values=list(inventory), state="readonly", width=18
    )
    brand_picker.grid(row=0, column=1, padx=(0, 16))

    ttk.Label(frame, text="Quantity:").grid(row=0, column=2, padx=(0, 6))
    quantity_picker = ttk.Spinbox(
        frame,
        textvariable=quantity,
        from_=0,
        to=inventory[brand.get()],
        state="readonly",
        width=5,
    )
    quantity_picker.grid(row=0, column=3)

    def update_quantity_limit(*_):
        stock = inventory[brand.get()]
        quantity_picker.configure(to=stock)
        if int(quantity.get()) > stock:
            quantity.set(str(stock))

    brand_picker.bind("<<ComboboxSelected>>", update_quantity_limit)
    return brand, quantity


window = tk.Tk()
window.title("Choose your gear")
window.resizable(False, False)

tennis_brand, tennis_quantity = add_product_selector(
    window, "Tennis balls", tennis_balls
)
pole_brand, pole_quantity = add_product_selector(window, "Ski poles", ski_poles)


def review_selection():
    selection = []
    if int(tennis_quantity.get()) > 0:
        selection.append(f'{tennis_quantity.get()} {tennis_brand.get()} tennis balls')
    if int(pole_quantity.get()) > 0:
        selection.append(f'{pole_quantity.get()} {pole_brand.get()} ski poles')

    if selection:
        messagebox.showinfo("Your selection", "\n".join(selection))
    else:
        messagebox.showinfo("Your selection", "Please choose at least one item.")


ttk.Button(window, text="Review selection", command=review_selection).pack(pady=10)
window.mainloop()
