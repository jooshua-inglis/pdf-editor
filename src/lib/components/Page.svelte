<script lang="ts">
    import type { PageData } from '$lib/types'
    import type { RenderTask } from 'pdfjs-dist/types/src/display/api'
    import Button from '$lib/components/ui/button.svelte'

    let {
        pageData,
        deletePage,
        class: className = '',
    }: {
        pageData: PageData
        deletePage: () => void
        class?: string
    } = $props()

    let canvasEl: HTMLCanvasElement | undefined = $state()
    let renderTask: RenderTask | undefined

    $effect(() => {
        const viewport = pageData.pageRenderer.getViewport({ scale: 0.6 })

        const canvas = canvasEl
        if (!canvas) {
            return
        }
        const context = canvas.getContext('2d')
        if (!context) {
            return
        }

        canvas.height = viewport.height
        canvas.width = viewport.width

        renderTask?.cancel()
        renderTask = pageData.pageRenderer.render({ canvasContext: context, viewport })
        renderTask.promise
            .then(() => {
                renderTask = undefined
            })
            .catch((e) => {
                if (e?.name === 'RenderingCancelledException') {
                    return
                }
                throw e
            })
    })
</script>

<div class={`rounded-lg p-5 text-center center-block ${className}`} style="max-width: fit-content">
    <div class="a4 relative mx-auto mb-2 shadow-md">
        <Button onclick={deletePage} class="absolute right-4 top-4 p-3 text-black">X</Button>
        <canvas bind:this={canvasEl} class="h-full w-full border-3"></canvas>
    </div>

    <h3>{pageData.docTitle} - page {pageData.number}</h3>
</div>
