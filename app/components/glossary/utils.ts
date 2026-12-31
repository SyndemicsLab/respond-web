export function generateGlossaryID(title: string) {
    return title.toLowerCase().replace(/\s/, "-");
}
