"""Optional desktop color picker for Adaptive Lab. Run with Python and Tk."""
from pathlib import Path
from build_lab import package, parse_color, WINDEA


def main():
    import tkinter as tk
    from tkinter import colorchooser, filedialog, messagebox, simpledialog
    from dual import pack
    from concurrent.futures import ThreadPoolExecutor

    root = tk.Tk()
    root.withdraw()
    source = filedialog.askopenfilename(title='Select the clean iris.shpk',
                                        filetypes=[('Shader package', '*.shpk')])
    if not source:
        return
    dual = messagebox.askyesno('Eye glow', 'Build a custom iris / sclera pair? Choose No for the v0.6a palette.')
    if dual:
        values = []
        for zone, start, default in [('Iris','#12ff82',100),('Sclera','#ff2040',35)]:
            _, color = colorchooser.askcolor(color=start, title=zone)
            if not color:
                return
            power = simpledialog.askinteger(zone, 'Strength in percent (0 preserves original)',
                                             initialvalue=default, minvalue=0, maxvalue=100)
            if power is None:
                return
            values.extend([parse_color(color), power])
        a,i,b,s = values
        label = f'{a} {i}% / {b} {s}%'
        rgb = f'{a}-{i}-{b}-{s}'
        version = '0.6b'
    else:
        _, color = colorchooser.askcolor(color='#ff2040', title='Choose an adaptive iris color')
        if not color:
            return
        rgb = parse_color(color)
        version = '0.6a'
        if rgb in (WINDEA, 'FFFFFF'):
            messagebox.showinfo('Already included', 'This color is included in the base palette.')
    output = filedialog.asksaveasfilename(title='Choose a NEW private pack filename',
        initialfile=f'Xela-Luminis-v{version}-{rgb}.pmp', defaultextension='.pmp',
        filetypes=[('Penumbra pack', '*.pmp')])
    if not output:
        return
    if Path(output).exists():
        messagebox.showerror('File exists', 'Choose a fresh filename. No file was changed.')
        return
    root.title(f'Xela Luminis v{version}')
    root.protocol('WM_DELETE_WINDOW', lambda: None)
    tk.Label(root, text=f'Building {rgb}…', padx=30, pady=24).pack()
    root.deiconify()
    with ThreadPoolExecutor(max_workers=1) as pool:
        if dual:
            job = pool.submit(pack, source, output, [(label,a,i,b,s)])
        else:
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
