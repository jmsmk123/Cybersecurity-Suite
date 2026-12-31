import tkinter as tk
from tkinter import messagebox, ttk


tennis_balls = {"Penn": 1, "Wilson": 1, "Dunlop": 4, "Head": 2, "Babolat": 3}
ski_poles = {"Leki": 3, "Black Diamond": 1, "Komperdell": 2}


def add_product_selector(parent, title, inventory):
    frame = ttk.LabelFrame(parent, text=title, style="Card.TLabelframe")
    frame.pack(fill="x", padx=18, pady=7)

    brand = tk.StringVar(value=next(iter(inventory)))
    quantity = tk.StringVar(value="1")

    ttk.Label(frame, text="Brand", style="Card.TLabel").grid(
        row=0, column=0, sticky="w", padx=(0, 8), pady=4
    )
    brand_picker = ttk.Combobox(
        frame, textvariable=brand, values=list(inventory), state="readonly", width=18
    )
    brand_picker.grid(row=0, column=1, padx=(0, 18), pady=4)

    ttk.Label(frame, text="Quantity", style="Card.TLabel").grid(
        row=0, column=2, sticky="w", padx=(0, 8), pady=4
    )
    quantity_picker = ttk.Spinbox(
        frame,
        textvariable=quantity,
        from_=0,
        to=inventory[brand.get()],
        state="readonly",
        width=5,
    )
    quantity_picker.grid(row=0, column=3, pady=4)
    stock_label = ttk.Label(
        frame,
        text=f'{inventory[brand.get()]} available',
        style="Stock.TLabel",
    )
    stock_label.grid(row=1, column=0, columnspan=4, sticky="w", pady=(6, 0))

    def update_quantity_limit(*_):
        available = inventory[brand.get()]
        quantity_picker.configure(to=available)
        stock_label.configure(text=f"{available} available")
        if int(quantity.get()) > available:
            quantity.set(str(available))

    brand_picker.bind("<<ComboboxSelected>>", update_quantity_limit)
    return brand, quantity


window = tk.Tk()
window.title("The Sport Shop")
window.configure(bg="#EAF2F8")
window.minsize(440, 360)

style = ttk.Style(window)
style.theme_use("clam")
style.configure("Shop.TFrame", background="#EAF2F8")
style.configure("Header.TFrame", background="#17324D")
style.configure(
    "HeaderTitle.TLabel",
    background="#17324D",
    foreground="#FFFFFF",
    font=("Arial", 20, "bold"),
)
style.configure(
    "HeaderSubtitle.TLabel",
    background="#17324D",
    foreground="#C9E6EA",
    font=("Arial", 10, "bold italic"),
)
style.configure(
    "Card.TLabelframe",
    background="#FFFFFF",
    bordercolor="#D5E1EA",
    relief="solid",
    padding=12,
)
style.configure(
    "Card.TLabelframe.Label",
    background="#FFFFFF",
    foreground="#167D8D",
    font=("Arial", 11, "bold"),
)
style.configure(
    "Card.TLabel",
    background="#FFFFFF",
    foreground="#23384D",
    font=("Arial", 10),
)
style.configure(
    "Stock.TLabel",
    background="#FFFFFF",
    foreground="#138A72",
    font=("Arial", 9, "bold"),
)
style.configure(
    "Accent.TButton",
    background="#137C8B",
    foreground="#FFFFFF",
    font=("Arial", 10, "bold"),
    padding=(18, 10),
    borderwidth=0,
)
style.map(
    "Accent.TButton",
    background=[("active", "#0F6470"), ("pressed", "#0B525C")],
)

header = ttk.Frame(window, style="Header.TFrame", padding=(22, 16))
header.pack(fill="x")
ttk.Label(header, text="The Sport Shop", style="HeaderTitle.TLabel").pack(anchor="w")
ttk.Label(
    header,
    text="Choose your gear and quantities",
    style="HeaderSubtitle.TLabel",
).pack(anchor="w", pady=(3, 0))

content = ttk.Frame(window, style="Shop.TFrame", padding=(0, 12, 0, 12))
content.pack(fill="both", expand=True)

tennis_brand, tennis_quantity = add_product_selector(
    content, "Tennis balls", tennis_balls
)
pole_brand, pole_quantity = add_product_selector(content, "Ski poles", ski_poles)


def review_selection():
    selection = []
    if int(tennis_quantity.get()) > 0:
        selection.append(f'{tennis_quantity.get()} {tennis_brand.get()} tennis balls')
    if int(pole_quantity.get()) > 0:
        selection.append(f'{pole_quantity.get()} {pole_brand.get()} ski poles')

    if selection:
        messagebox.showinfo("Checkout", "\n".join(selection))
    else:
        messagebox.showinfo("Your selection", "Please choose at least one item.")


ttk.Button(
    content,
    text="Review selection",
    style="Accent.TButton",
    command=review_selection,
).pack(pady=(6, 12))
window.mainloop()
