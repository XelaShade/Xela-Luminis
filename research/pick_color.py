"""Optional desktop color picker for Adaptive Lab. Run with Python and Tk."""
from pathlib import Path
from build_lab import package, parse_color, WINDEA


def main():
    import tkinter as tk
    from tkinter import colorchooser, filedialog, messagebox
    from concurrent.futures import ThreadPoolExecutor

    root = tk.Tk()
    root.withdraw()
    source = filedialog.askopenfilename(title='Select the clean iris.shpk',
                                        filetypes=[('Shader package', '*.shpk')])
    if not source:
        return
    _, color = colorchooser.askcolor(color='#ff2040', title='Choose an adaptive iris color')
    if not color:
        return
    rgb = parse_color(color)
    if rgb in (WINDEA, 'FFFFFF'):
        messagebox.showinfo('Already included', 'This color is included in the base palette.')
    output = filedialog.asksaveasfilename(title='Choose a NEW private pack filename',
        initialfile=f'Xela-Luminis-v0.6a-{rgb}.pmp', defaultextension='.pmp',
        filetypes=[('Penumbra pack', '*.pmp')])
    if not output:
        return
    if Path(output).exists():
        messagebox.showerror('File exists', 'Choose a fresh filename. No file was changed.')
        return
    root.title('Xela Luminis v0.6a')
    root.protocol('WM_DELETE_WINDOW', lambda: None)
    tk.Label(root, text=f'Building #{rgb} and the base palette…', padx=30, pady=24).pack()
    root.deiconify()
    with ThreadPoolExecutor(max_workers=1) as pool:
        job = pool.submit(package, Path(source), Path(output), rgb)

        def poll():
            if not job.done():
                root.after(200, poll)
                return
            try:
                job.result()
            except Exception as exc:
                messagebox.showerror('Build failed', str(exc))
            else:
                messagebox.showinfo('Pack ready', output)
            root.destroy()

        poll()
        root.mainloop()


if __name__ == '__main__':
    main()
