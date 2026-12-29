export type Asset = { id: string; name: string };

export function AssetChoices({
  name,
  title,
  items,
  selected = [],
}: {
  name: string;
  title: string;
  items: Asset[];
  selected?: string[];
}) {
  const choices = new Map(items.map((item) => [item.id, item.name]));
  for (const id of selected)
    if (!choices.has(id)) choices.set(id, id + '（非活跃）');
  return (
    <fieldset className="min-w-0">
      <legend>{title}</legend>
      <div className="mt-1 max-h-32 overflow-auto rounded-lg border border-slate-700 p-3 space-y-2">
        {!choices.size && <span className="text-slate-400">暂无活跃资产</span>}
        {[...choices].map(([id, label]) => (
          <label className="flex gap-2 break-all" key={id}>
            <input
              type="checkbox"
              name={name}
              value={id}
              defaultChecked={selected.includes(id)}
            />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
