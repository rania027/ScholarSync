from pydantic import BaseModel, Field


class DefinitionItem(BaseModel):
    term: str = Field(..., min_length=1, description="Key academic or technical term")
    definition: str = Field(..., min_length=1, description="Clear, grounded definition from the PDF")


class SummaryContent(BaseModel):
    overview: str = Field(..., min_length=1, description="Concise overview of the academic document")
    important_topics: list[str] = Field(default_factory=list, description="Main academic topics covered")
    key_points: list[str] = Field(default_factory=list, description="Essential study takeaways and concepts")
    important_definitions: list[DefinitionItem] = Field(
        default_factory=list, description="Important technical terms and definitions"
    )


class SummarizeResponse(BaseModel):
    document_title: str
    page_count: int
    char_count: int
    chunked: bool
    summary: SummaryContent
