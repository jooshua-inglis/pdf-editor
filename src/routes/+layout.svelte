<script lang="ts">
    import '../app.css'

    let { children } = $props()
</script>

<svelte:head>
    <title>pdf.inglis</title>
    <meta name="description" content="Edit your pdfs here!" />
</svelte:head>

{@render children()}
