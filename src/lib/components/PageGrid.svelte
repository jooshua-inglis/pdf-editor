<script lang="ts">
    import type { PageData } from '$lib/types'
    import Page from './Page.svelte'
    import { dndzone, type DndEvent } from 'svelte-dnd-action'

    let {
        pages,
        reorderPages,
        deletePage,
    }: {
        pages: PageData[]
        reorderPages: (pages: PageData[]) => void
        deletePage: (index: number) => void
    } = $props()

    function handleDndUpdate(e: CustomEvent<DndEvent<PageData>>) {
        reorderPages(e.detail.items)
    }
</script>

<div
    use:dndzone={{ items: pages, flipDurationMs: 200 }}
    onconsider={handleDndUpdate}
    onfinalize={handleDndUpdate}
    class="flex flex-wrap justify-evenly">
    {#each pages as page, index (page.id)}
        <Page class="basis-80" pageData={page} deletePage={() => deletePage(index)} />
    {/each}
</div>
