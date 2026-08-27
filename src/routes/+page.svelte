<script lang="ts">
    import type { PageData } from '$lib/types'
    import PageGrid from '$lib/components/PageGrid.svelte'
    import AddFile from '$lib/components/AddFile.svelte'
    import Button from '$lib/components/ui/button.svelte'
    import { addFiles as convertFiles, filesFromDropEvent, openFilePicker, exportPages } from '$lib/pdf'

    let pages = $state<PageData[]>([])

    const importDocument = async () => {
        const files = await openFilePicker()
        await addFiles(files)
    }

    const exportDocument = async () => {
        await exportPages(pages)
    }

    const addFiles = async (files: File[]) => {
        const newPages = await convertFiles(files)
        pages = [...pages, ...newPages]
    }

    const onDropHandler = (event: DragEvent) => {
        event.preventDefault()
        return addFiles(filesFromDropEvent(event))
    }

    const reorderPages = (newPages: PageData[]) => {
        pages = newPages
    }

    const deletePage = (index: number) => {
        pages = pages.filter((_, i) => i !== index)
    }
</script>

<div
    class="h-[1px] min-h-[100dvh] bg-[linear-gradient(to_right,#80808033_1px,transparent_1px),linear-gradient(to_bottom,#80808033_1px,transparent_1px)] bg-[size:70px_70px] p-4 prose-h4:xl:text-2xl prose-h4:lg:text-xl prose-h4:text-lg"
    id="drop_zone"
    role="region"
    aria-label="PDF drop zone"
    ondrop={onDropHandler}
    ondragover={(e) => e.preventDefault()}>
    <div class="z-50 fixed flex flex-col-reverse bottom-10 right-10 gap-10">
        {#if pages.length !== 0}
            <Button size="xl" onclick={exportDocument}>Export</Button>
        {/if}
        <Button size="xl" onclick={importDocument}>Import</Button>
    </div>
    {#if pages.length !== 0}
        <PageGrid {pages} {reorderPages} {deletePage} />
    {:else}
        <AddFile />
    {/if}
</div>
